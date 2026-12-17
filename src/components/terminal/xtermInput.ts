import type { Terminal } from "@xterm/xterm";

/* --------- Mac Shortcuts + Image Paste --------- */

const META_KEYS: Record<string, string> = {
  Backspace: "\x15", // kill line
  ArrowLeft: "\x01", // line start
  ArrowRight: "\x05", // line end
};

const SUPPORTED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

function quoteShellPath(filePath: string): string {
  if (/^[A-Za-z0-9_./:-]+$/.test(filePath)) return filePath;
  return `'${filePath.replace(/'/g, "'\\''")}'`;
}

/** Wires Cmd+Backspace/Arrows, Opt+Backspace and image paste. Returns a cleanup fn. */
export function attachTerminalInput(
  term: Terminal,
  container: HTMLElement,
  sendInput: (data: string) => void,
): () => void {
  term.attachCustomKeyEventHandler((e) => {
    if (e.type !== "keydown") return true;
    if (e.shiftKey && e.key === "Enter") {
      sendInput("\x1b\r"); // ESC+CR = newline in Claude Code
      return false;
    }
    const seq = e.metaKey
      ? META_KEYS[e.key]
      : e.altKey && e.key === "Backspace"
        ? "\x17"
        : undefined;
    if (seq === undefined) return true;
    sendInput(seq);
    return false;
  });

  // Browser terminals can't read OS clipboard images: save the file, type its quoted path.
  const onPaste = (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      const mime = items[i].type.split(";")[0].trim().toLowerCase();
      if (!SUPPORTED_IMAGE_TYPES.has(mime)) continue;
      const file = items[i].getAsFile();
      if (!file) continue;
      e.preventDefault();
      e.stopPropagation();
      void fetch("/api/terminal/paste-image", {
        method: "POST",
        headers: { "Content-Type": mime },
        body: file,
      })
        .then((res) => (res.ok ? (res.json() as Promise<{ path?: string }>) : null))
        .then((json) => {
          if (json?.path) sendInput(`${quoteShellPath(json.path)} `);
        })
        .catch(() => {
          // Ignore network errors during clipboard image paste
        });
      return;
    }
  };
  container.addEventListener("paste", onPaste, true);
  return () => container.removeEventListener("paste", onPaste, true);
}
