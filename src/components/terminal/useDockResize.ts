"use client";

import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";

/* --------- Hook: Drag-to-Resize Left Border --------- */

export function useDockResize(setWidth: (width: number) => void) {
  const [dragging, setDragging] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const onMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      cleanupRef.current?.();
      setDragging(true);

      const prevSelect = document.body.style.userSelect;
      const prevCursor = document.body.style.cursor;
      document.body.style.userSelect = "none";
      document.body.style.cursor = "col-resize";

      let rafId = 0;
      let pendingWidth: number | null = null;

      const onMouseMove = (moveEvent: MouseEvent) => {
        pendingWidth = window.innerWidth - moveEvent.clientX;
        if (rafId !== 0) return;
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          if (pendingWidth !== null) {
            setWidth(pendingWidth);
            pendingWidth = null;
          }
        });
      };

      const finish = () => {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        setDragging(false);
        document.body.style.userSelect = prevSelect;
        document.body.style.cursor = prevCursor;
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", finish);
        window.removeEventListener("blur", finish);
        cleanupRef.current = null;
      };

      cleanupRef.current = finish;
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", finish);
      window.addEventListener("blur", finish);
    },
    [setWidth],
  );

  return { dragging, onMouseDown };
}
