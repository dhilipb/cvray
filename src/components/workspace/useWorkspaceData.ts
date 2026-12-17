"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { JobWithProfileSummary } from "@/lib/types";
import { useDataSync } from "@/lib/hooks/useDataSync";
import type { ProfileWithCount } from "@/components/cv/ProfileCard";
import type { ToastState } from "@/components/cv/Toast";

/* --------- Hook: Workspace Data & Actions --------- */

export function useWorkspaceData() {
  const [profiles, setProfiles] = useState<ProfileWithCount[]>([]);
  const [applications, setApplications] = useState<JobWithProfileSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);

  const fetchAll = useCallback(async () => {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    try {
      setError(null);
      const [profRes, appRes] = await Promise.all([
        fetch("/api/profiles", { signal: controller.signal }),
        fetch("/api/applications", { signal: controller.signal }),
      ]);
      const [profData, appData] = await Promise.all([
        profRes.json().catch(() => ({})),
        appRes.json().catch(() => ({})),
      ]);
      if (controller.signal.aborted) return;

      if (profRes.ok && profData.success) setProfiles(profData.profiles ?? []);
      else setError(profData.error || "Failed to load workspace data");
      if (appRes.ok && appData.success) setApplications(appData.applications ?? appData.jobs ?? []);
    } catch {
      if (!controller.signal.aborted) {
        setError("Failed to connect to workspace API");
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

  const handleLoadSample = useCallback(async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      if (!res.ok) throw new Error();
      setToast({ message: "Sample Base CV and applications loaded", severity: "success" });
      await fetchAll();
    } catch {
      setToast({ message: "Failed to load sample workspace", severity: "error" });
    } finally {
      setSeeding(false);
    }
  }, [fetchAll]);

  const deleteProfile = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const res = await fetch(`/api/profiles/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
        setToast({ message: "Base CV deleted", severity: "success" });
        await fetchAll();
        return true;
      } catch {
        setToast({ message: "Failed to delete Base CV", severity: "error" });
        return false;
      }
    },
    [fetchAll],
  );

  return {
    profiles,
    applications,
    loading,
    error,
    seeding,
    toast,
    setToast,
    fetchAll,
    handleLoadSample,
    deleteProfile,
  };
}
