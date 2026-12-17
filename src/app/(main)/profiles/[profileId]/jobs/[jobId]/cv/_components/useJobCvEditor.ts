"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CVData } from "@/lib/types";
import { parseCv } from "@/lib/cv/mutations";
import { useDataSync } from "@/lib/hooks/useDataSync";
import type { SaveStatus } from "./CvTopBar";
import type { JobWithProfile } from "./JobDetailsTab";

/* --------- Constants --------- */

const MAX_HISTORY = 30;
const AUTOSAVE_DELAY_MS = 800;

/* --------- Hook: Job CV Editor State, Autosave & Live Sync --------- */

export function useJobCvEditor(profileId: string, jobId: string) {
  const [job, setJob] = useState<JobWithProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localCvData, setLocalCvData] = useState<CVData | null>(null);
  const [history, setHistory] = useState<{ cv: CVData; label: string }[]>([]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [syncVersion, setSyncVersion] = useState(0);

  const cvRef = useRef<CVData | null>(null);
  const historyRef = useRef<{ cv: CVData; label: string }[]>([]);
  const lastSerializedCvRef = useRef<string | null>(null);
  const saveStatusRef = useRef<SaveStatus>("saved");
  saveStatusRef.current = saveStatus;

  const editVersion = useRef(0);
  const savedVersion = useRef(0);
  const saveChain = useRef<Promise<void>>(Promise.resolve());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);

  const fetchJob = useCallback(
    async (silent = false) => {
      fetchAbortRef.current?.abort();
      const controller = new AbortController();
      fetchAbortRef.current = controller;

      try {
        if (!silent) {
          setLoading(true);
          setError(null);
        }
        const res = await fetch(`/api/profiles/${profileId}/jobs/${jobId}`, {
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (controller.signal.aborted) return;

        if (res.ok && data.success && data.job) {
          // Never clobber local unsaved edits if the user typed while silent SSE fetch was in flight.
          if (silent && saveStatusRef.current !== "saved") return;

          const cv =
            parseCv(data.job.tweakedCvJson) ?? parseCv(data.job.userProfile?.parsedProfileJson);
          if (!cv) {
            if (!silent) setError("This job's CV data is missing or corrupted.");
            return;
          }
          setJob(data.job);
          const serialized = JSON.stringify(cv);
          if (serialized !== lastSerializedCvRef.current) {
            lastSerializedCvRef.current = serialized;
            cvRef.current = cv;
            setLocalCvData(cv);
            setSyncVersion((v) => v + 1);
          }
        } else if (!silent) {
          setError(data.error || "Failed to fetch job details");
        }
      } catch {
        if (!controller.signal.aborted && !silent) {
          setError("An error occurred while loading this job.");
        }
      } finally {
        if (!controller.signal.aborted && !silent) setLoading(false);
      }
    },
    [profileId, jobId],
  );

  // Reset param-scoped state and abort/cancel timers on job switch or unmount.
  useEffect(() => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    editVersion.current = 0;
    savedVersion.current = 0;
    historyRef.current = [];
    lastSerializedCvRef.current = null;
    setHistory([]);
    setSaveStatus("saved");
    void fetchJob(false);

    return () => {
      fetchAbortRef.current?.abort();
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
    };
  }, [fetchJob]);

  useDataSync(() => {
    if (saveStatusRef.current === "saved") void fetchJob(true);
  });

  useEffect(() => {
    if (saveStatus === "saved") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saveStatus]);

  const save = useCallback(() => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    saveChain.current = saveChain.current.then(async () => {
      while (editVersion.current !== savedVersion.current && cvRef.current) {
        const version = editVersion.current;
        const serialized = JSON.stringify(cvRef.current);
        setSaveStatus("saving");
        try {
          const res = await fetch(`/api/profiles/${profileId}/jobs/${jobId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tweakedCvJson: serialized }),
          });
          if (!res.ok) throw new Error();
          savedVersion.current = Math.max(savedVersion.current, version);
          lastSerializedCvRef.current = serialized;
        } catch {
          setSaveStatus("error");
          return;
        }
      }
      setSaveStatus("saved");
    });
    return saveChain.current;
  }, [profileId, jobId]);

  const scheduleSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void save();
    }, AUTOSAVE_DELAY_MS);
  }, [save]);

  const commit = useCallback(
    (next: CVData, label: string, bumpWizardSync = false) => {
      const prev = cvRef.current;
      if (prev) {
        const nextHistory = [...historyRef.current.slice(-(MAX_HISTORY - 1)), { cv: prev, label }];
        historyRef.current = nextHistory;
        setHistory(nextHistory);
      }
      cvRef.current = next;
      lastSerializedCvRef.current = JSON.stringify(next);
      setLocalCvData(next);
      if (bumpWizardSync) setSyncVersion((v) => v + 1);
      editVersion.current += 1;
      setSaveStatus("unsaved");
      scheduleSave();
    },
    [scheduleSave],
  );

  const undo = useCallback(() => {
    const currentHistory = historyRef.current;
    const last = currentHistory[currentHistory.length - 1];
    if (!last) return;
    const nextHistory = currentHistory.slice(0, -1);
    historyRef.current = nextHistory;
    setHistory(nextHistory);
    cvRef.current = last.cv;
    lastSerializedCvRef.current = JSON.stringify(last.cv);
    setLocalCvData(last.cv);
    setSyncVersion((v) => v + 1);
    editVersion.current += 1;
    setSaveStatus("unsaved");
    scheduleSave();
  }, [scheduleSave]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable=true], .xterm")) return;
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo]);

  return {
    job,
    setJob,
    loading,
    error,
    localCvData,
    cvRef,
    history,
    saveStatus,
    syncVersion,
    refetch: () => void fetchJob(false),
    save,
    commit,
    undo,
  };
}
