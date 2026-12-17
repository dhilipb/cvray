"use client";

import type React from "react";
import { useCallback, useState } from "react";

/* --------- Hook: Drag-to-Resize Left Border --------- */

export function useDockResize(setWidth: (width: number) => void) {
  const [dragging, setDragging] = useState(false);

  const onMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(true);
      const prevSelect = document.body.style.userSelect;
      const prevCursor = document.body.style.cursor;
      document.body.style.userSelect = "none";
      document.body.style.cursor = "col-resize";

      const onMouseMove = (moveEvent: MouseEvent) => {
        setWidth(window.innerWidth - moveEvent.clientX);
      };

      const onMouseUp = () => {
        setDragging(false);
        document.body.style.userSelect = prevSelect;
        document.body.style.cursor = prevCursor;
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [setWidth],
  );

  return { dragging, onMouseDown };
}
