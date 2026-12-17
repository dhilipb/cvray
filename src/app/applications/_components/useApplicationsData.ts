"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { JobWithProfileSummary } from "@/lib/types";
import { useDataSync } from "@/lib/hooks/useDataSync";
import type { ProfileWithCount } from "@/components/cv/ProfileCard";
import type { Job } from "@/components/cv/jobUtils";
import type { ToastState } from "@/components/cv/Toast";

/* --------- Hook: All Applications Data & Mutations --------- */

export function useApplicationsData() {
  const [applications, setApplications] = useState<JobWithProfileSummary[]>([]);
  const [profiles, setProfiles] = useState<ProfileWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const fetchAbortRef = useRef<AbortController | null>(null);
  const statusSeqRef = useRef<Map<string, number>>(new Map());

  const fetchAll = useCallback(async () => {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    try {
      setError(null);
      const [appRes, profRes] = await Promise.all([
        fetch("/api/applications", { signal: controller.signal }),
        fetch("/api/profiles", { signal: controller.signal }),
      ]);
      const [appData, profData] = await Promise.all([
        appRes.json().catch(() => ({})),
        profRes.json().catch(() => ({})),
      ]);
      if (controller.signal.aborted) return;

      if (appRes.ok && appData.success) {
        setApplications(appData.applications ?? appData.jobs ?? []);
      } else {
        setError(appData.error || "Failed to load applications");
      }
      if (profRes.ok && profData.success) {
        setProfiles(profData.profiles ?? []);
      }
    } catch {
      if (!controller.signal.aborted) {
        setError("Failed to connect to applications API");
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll();
    return () => fetchAbortRef.current?.abort();
  }, [fetchAll]);

  useDataSync(() => {
    void fetchAll();
  });

  const handleStatusChange = useCallback(
    async (job: Job, status: string) => {
      if (!job.userProfileId) return;
      const seq = (statusSeqRef.current.get(job.id) ?? 0) + 1;
      statusSeqRef.current.set(job.id, seq);

      setApplications((list) => list.map((j) => (j.id === job.id ? { ...j, status } : j)));
      try {
        const res = await fetch(`/api/profiles/${job.userProfileId}/jobs/${job.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        if (!res.ok) throw new Error();
        if (statusSeqRef.current.get(job.id) !== seq) return;
        setToast({ message: `Moved to ${status}`, severity: "success" });
      } catch {
        if (statusSeqRef.current.get(job.id) !== seq) return;
        void fetchAll();
        setToast({ message: "Failed to update status", severity: "error" });
      }
    },
    [fetchAll],
  );

  const handleDuplicate = useCallback(
    async (job: Job) => {
      if (!job.userProfileId) return;
      try {
        const res = await fetch(`/api/profiles/${job.userProfileId}/jobs/${job.id}/duplicate`, {
          method: "POST",
        });
        if (!res.ok) throw new Error();
        setToast({ message: "Application duplicated", severity: "success" });
        await fetchAll();
      } catch {
        setToast({ message: "Failed to duplicate application", severity: "error" });
      }
    },
    [fetchAll],
  );

  const deleteJob = useCallback(async (job: Job): Promise<boolean> => {
    if (!job.userProfileId) return false;
    try {
      const res = await fetch(`/api/profiles/${job.userProfileId}/jobs/${job.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setApplications((list) => list.filter((j) => j.id !== job.id));
      setToast({ message: "Application deleted", severity: "success" });
      return true;
    } catch {
      setToast({ message: "Failed to delete application", severity: "error" });
      return false;
    }
  }, []);

  return {
    applications,
    profiles,
    loading,
    error,
    toast,
    setToast,
    fetchAll,
    handleStatusChange,
    handleDuplicate,
    deleteJob,
  };
}
