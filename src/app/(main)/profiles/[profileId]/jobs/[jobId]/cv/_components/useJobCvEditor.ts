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

  const cvRef = useRef<CVData | null>(null);
  const saveStatusRef = useRef<SaveStatus>("saved");
  saveStatusRef.current = saveStatus;
  const editVersion = useRef(0);
  const savedVersion = useRef(0);
  const saveChain = useRef<Promise<void>>(Promise.resolve());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchJob = useCallback(
    async (silent = false) => {
      try {
        const res = await fetch(`/api/profiles/${profileId}/jobs/${jobId}`);
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success && data.job) {
          const cv =
            parseCv(data.job.tweakedCvJson) ?? parseCv(data.job.userProfile?.parsedProfileJson);
          if (!cv) {
            if (!silent) setError("This job's CV data is missing or corrupted.");
            return;
          }
          setJob(data.job);
          cvRef.current = cv;
          setLocalCvData(cv);
        } else if (!silent) {
          setError(data.error || "Failed to fetch job details");
        }
      } catch {
        if (!silent) setError("An error occurred while loading this job.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [profileId, jobId],
  );

  useEffect(() => {
    void fetchJob(false);
  }, [fetchJob]);

  useDataSync(() => {
    if (saveStatusRef.current === "saved") void fetchJob(true);
  });

  const save = useCallback(() => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    saveChain.current = saveChain.current.then(async () => {
      const version = editVersion.current;
      if (version === savedVersion.current || !cvRef.current) return;
      setSaveStatus("saving");
      try {
        const res = await fetch(`/api/profiles/${profileId}/jobs/${jobId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tweakedCvJson: JSON.stringify(cvRef.current) }),
        });
        if (!res.ok) throw new Error();
        savedVersion.current = Math.max(savedVersion.current, version);
        setSaveStatus(editVersion.current === savedVersion.current ? "saved" : "unsaved");
      } catch {
        setSaveStatus("error");
      }
    });
    return saveChain.current;
  }, [profileId, jobId]);

  const scheduleSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(save, AUTOSAVE_DELAY_MS);
  }, [save]);

  const commit = useCallback(
    (next: CVData, label: string) => {
      const prev = cvRef.current;
      if (prev) setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), { cv: prev, label }]);
      cvRef.current = next;
      setLocalCvData(next);
      editVersion.current += 1;
      setSaveStatus("unsaved");
      scheduleSave();
    },
    [scheduleSave],
  );

  const undo = useCallback(() => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    cvRef.current = last.cv;
    setLocalCvData(last.cv);
    editVersion.current += 1;
    setSaveStatus("unsaved");
    scheduleSave();
  }, [history, scheduleSave]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable=true]")) return;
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
    save,
    commit,
    undo,
  };
}
