#!/usr/bin/env python3
"""POSIX PTY bridge: multiplexes a child TTY over line-delimited JSON on stdio."""

import base64
import errno
import fcntl
import json
import os
import pty
import select
import signal
import struct
import subprocess
import sys
import termios

# --------- Helpers ---------


def emit(payload: dict) -> None:
    try:
        sys.stdout.write(json.dumps(payload, separators=(",", ":")) + "\n")
        sys.stdout.flush()
    except BrokenPipeError:
        pass


def parse_dim(env_name: str, default: int, lo: int, hi: int) -> int:
    try:
        return max(lo, min(hi, int(os.environ.get(env_name, str(default)))))
    except ValueError:
        return default


def set_winsize(fd: int, rows: int, cols: int) -> None:
    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))


def write_all(fd: int, data: bytes) -> None:
    view = memoryview(data)
    written = 0
    while written < len(view):
        try:
            n = os.write(fd, view[written:])
            if n <= 0:
                break
            written += n
        except OSError as exc:
            if exc.errno == errno.EINTR:
                continue
            if exc.errno == errno.EAGAIN:
                try:
                    select.select([], [fd], [], 0.1)
                except (InterruptedError, OSError, ValueError):
                    break
                continue
            break


def terminate_group(pgid: int, proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    for sig in (signal.SIGTERM, signal.SIGKILL):
        try:
            os.killpg(pgid, sig)
        except (ProcessLookupError, PermissionError):
            try:
                proc.terminate() if sig == signal.SIGTERM else proc.kill()
            except ProcessLookupError:
                return
        if sig == signal.SIGTERM:
            try:
                proc.wait(timeout=1.5)
                return
            except subprocess.TimeoutExpired:
                pass


def handle_stdin_message(line: str, master_fd: int, pgid: int) -> None:
    try:
        msg = json.loads(line)
    except json.JSONDecodeError:
        return
    msg_type = msg.get("type")
    if msg_type == "input":
        data_str = msg.get("data")
        if isinstance(data_str, str) and data_str:
            write_all(master_fd, data_str.encode("utf-8"))
    elif msg_type == "resize":
        c, r = msg.get("cols"), msg.get("rows")
        if isinstance(c, int) and isinstance(r, int):
            try:
                set_winsize(master_fd, max(1, min(200, r)), max(2, min(500, c)))
                os.killpg(pgid, signal.SIGWINCH)
            except (OSError, ProcessLookupError):
                pass


# --------- Main Bridge Loop ---------


def main() -> int:
    if len(sys.argv) < 2:
        sys.stderr.write("Usage: pty-bridge.py <command> [args...]\n")
        return 2

    cols = parse_dim("COLUMNS", 100, 2, 500)
    rows = parse_dim("LINES", 30, 1, 200)
    master_fd, slave_fd = pty.openpty()
    try:
        set_winsize(master_fd, rows, cols)
        set_winsize(slave_fd, rows, cols)

        def setup_ctty() -> None:
            try:
                fcntl.ioctl(0, termios.TIOCSCTTY, 0)
            except OSError:
                pass

        proc = subprocess.Popen(
            sys.argv[1:],
            cwd=os.getcwd(),
            env=os.environ.copy(),
            stdin=slave_fd,
            stdout=slave_fd,
            stderr=slave_fd,
            start_new_session=True,
            preexec_fn=setup_ctty,
            close_fds=True,
        )
    except Exception:
        try:
            os.close(master_fd)
        except OSError:
            pass
        try:
            os.close(slave_fd)
        except OSError:
            pass
        raise
    os.close(slave_fd)
    pgid = proc.pid
    stop_requested = False

    def handle_signal(_signum: int, _frame: object) -> None:
        nonlocal stop_requested
        stop_requested = True

    signal.signal(signal.SIGTERM, handle_signal)
    signal.signal(signal.SIGINT, handle_signal)

    stdin_fd = sys.stdin.fileno()
    stdin_buf = b""

    try:
        while not stop_requested:
            try:
                readable, _, _ = select.select([sys.stdin, master_fd], [], [], 0.25)
            except InterruptedError:
                continue
            except (OSError, ValueError):
                break

            if not readable:
                if proc.poll() is not None:
                    break
                continue

            if sys.stdin in readable:
                try:
                    raw = os.read(stdin_fd, 65536)
                except OSError:
                    raw = b""
                if not raw:
                    stop_requested = True
                    break
                stdin_buf += raw
                if len(stdin_buf) > 1024 * 1024:
                    stdin_buf = stdin_buf[-1024 * 1024 :]
                if b"\n" in stdin_buf:
                    parts = stdin_buf.split(b"\n")
                    stdin_buf = parts.pop()
                    for line_bytes in parts:
                        line = line_bytes.decode("utf-8", errors="replace").strip()
                        if line:
                            handle_stdin_message(line, master_fd, pgid)

            if master_fd in readable:
                try:
                    chunk = os.read(master_fd, 16384)
                except OSError as exc:
                    if exc.errno in (errno.EAGAIN, errno.EINTR):
                        continue
                    break
                if not chunk:
                    break
                emit({"type": "output", "data": base64.b64encode(chunk).decode("ascii")})
    finally:
        if stop_requested:
            terminate_group(pgid, proc)
        try:
            os.close(master_fd)
        except OSError:
            pass

    exit_code = proc.poll()
    if exit_code is None:
        try:
            exit_code = proc.wait(timeout=1.5)
        except subprocess.TimeoutExpired:
            terminate_group(pgid, proc)
            exit_code = proc.poll() if proc.poll() is not None else -1

    emit({"type": "exit", "code": exit_code if exit_code is not None else 0})
    return 0


if __name__ == "__main__":
    sys.exit(main())
