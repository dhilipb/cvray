import type { Terminal } from "@xterm/xterm";

/* --------- Mac Shortcuts + Image Paste --------- */

const META_KEYS: Record<string, string> = {
  Backspace: "\x15", // kill line
  ArrowLeft: "\x01", // line start
  ArrowRight: "\x05", // line end
};

/** Wires Cmd+Backspace/Arrows, Opt+Backspace and image paste. Returns a cleanup fn. */
export function attachTerminalInput(
  term: Terminal,
  container: HTMLElement,
  sendInput: (data: string) => void,
): () => void {
  term.attachCustomKeyEventHandler((e) => {
    if (e.type !== "keydown") return true;
    const seq = e.metaKey
      ? META_KEYS[e.key]
      : e.altKey && e.key === "Backspace"
        ? "\x17"
        : undefined;
    if (seq === undefined) return true;
    sendInput(seq);
    return false;
  });

  // Browser terminals can't read OS clipboard images: save the file, type its path.
  const onPaste = (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      const file = items[i].type.startsWith("image/") ? items[i].getAsFile() : null;
      if (!file) continue;
      e.preventDefault();
      e.stopPropagation();
      void fetch("/api/terminal/paste-image", {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      })
        .then((res) => (res.ok ? (res.json() as Promise<{ path: string }>) : null))
        .then((json) => {
          if (json) sendInput(`${json.path} `);
        });
      return;
    }
  };
  container.addEventListener("paste", onPaste, true);
  return () => container.removeEventListener("paste", onPaste, true);
}
