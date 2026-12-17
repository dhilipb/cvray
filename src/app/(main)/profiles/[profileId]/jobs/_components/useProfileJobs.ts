"use client";

import { useCallback, useEffect, useState } from "react";
import type { CVData } from "@/lib/types";
import { useDataSync } from "@/lib/hooks/useDataSync";
import type { Job } from "@/components/cv/jobUtils";
import type { ToastState } from "@/components/cv/Toast";

/* --------- Hook: Profile Jobs & Base CV --------- */

export function useProfileJobs(profileId: string) {
  const [profileName, setProfileName] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [cv, setCv] = useState<CVData | null>(null);
  const [cvError, setCvError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      setError(null);
      const [jobsRes, profRes] = await Promise.all([
        fetch(`/api/profiles/${profileId}/jobs`),
        fetch(`/api/profiles/${profileId}`),
      ]);
      const [jobsData, profData] = await Promise.all([
        jobsRes.json().catch(() => ({})),
        profRes.json().catch(() => ({})),
      ]);
      if (jobsRes.ok && jobsData.success) setJobs(jobsData.jobs ?? []);
      else setError(jobsData.error || "Failed to fetch applications");

      if (profRes.ok && profData.success && profData.profile) {
        setProfileName(profData.profile.name ?? "");
        const { parseCv } = await import("@/lib/cv/mutations");
        const parsed = parseCv(profData.profile.parsedProfileJson);
        setCv(parsed);
        setCvError(parsed ? null : "Could not load Base CV");
      }
    } catch {
      setError("An error occurred while loading applications");
    } finally {
      setLoading(false);
    }
  }, [profileId]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  useDataSync(() => {
    void fetchAll();
  });

  const jobUrl = useCallback((id: string) => `/api/profiles/${profileId}/jobs/${id}`, [profileId]);

  const handleStatusChange = useCallback(
    async (job: Job, status: string) => {
      setJobs((list) => list.map((j) => (j.id === job.id ? { ...j, status } : j)));
      try {
        const res = await fetch(jobUrl(job.id), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error();
        setJobs((list) => list.map((j) => (j.id === job.id ? data.job : j)));
        setToast({ message: `Moved to ${status}`, severity: "success" });
      } catch {
        setJobs((list) => list.map((j) => (j.id === job.id ? job : j)));
        setToast({ message: "Failed to update status", severity: "error" });
      }
    },
    [jobUrl],
  );

  const handleDuplicate = useCallback(
    async (job: Job) => {
      try {
        const res = await fetch(`${jobUrl(job.id)}/duplicate`, { method: "POST" });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error();
        setJobs((list) => [data.job, ...list]);
        setToast({ message: "Application duplicated", severity: "success" });
      } catch {
        setToast({ message: "Failed to duplicate application", severity: "error" });
      }
    },
    [jobUrl],
  );

  const deleteJob = useCallback(
    async (job: Job): Promise<boolean> => {
      try {
        const res = await fetch(jobUrl(job.id), { method: "DELETE" });
        if (!res.ok) throw new Error();
        setJobs((list) => list.filter((j) => j.id !== job.id));
        setToast({ message: "Application deleted", severity: "success" });
        return true;
      } catch {
        setToast({ message: "Failed to delete application", severity: "error" });
        return false;
      }
    },
    [jobUrl],
  );

  return {
    profileName,
    jobs,
    loading,
    error,
    toast,
    setToast,
    cv,
    cvError,
    fetchAll,
    handleStatusChange,
    handleDuplicate,
    deleteJob,
  };
}
