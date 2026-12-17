"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Button, Alert } from "@mui/material";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import { useRouter } from "next/navigation";
import { useTerminal } from "@/components/terminal/TerminalContext";
import { useDataSync } from "@/lib/hooks/useDataSync";
import type { ProfileWithCount } from "@/components/cv/ProfileCard";
import { CreateProfileDialog } from "@/components/cv/CreateProfileDialog";
import { NewJobDialog } from "@/components/cv/NewJobDialog";
import { ConfirmDialog } from "@/components/cv/ConfirmDialog";
import { Toast, type ToastState } from "@/components/cv/Toast";
import { BaseCvGridSection } from "@/components/workspace/BaseCvGridSection";
import { PageContainer, PageHeader } from "@/components/layout/Page";

/* --------- ProfilesPage Component --------- */

export default function ProfilesPage() {
  const router = useRouter();
  const { updatePageContext } = useTerminal();

  const [profiles, setProfiles] = useState<ProfileWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [newJobProfileId, setNewJobProfileId] = useState<string | null>(null);
  const [deletingProfile, setDeletingProfile] = useState<ProfileWithCount | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    updatePageContext({ route: "/profiles" });
  }, [updatePageContext]);

  const fetchAbortRef = useRef<AbortController | null>(null);

  const fetchProfiles = useCallback(async () => {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    try {
      setError(null);
      const res = await fetch("/api/profiles", { signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      if (controller.signal.aborted) return;
      if (res.ok && data.success) setProfiles(data.profiles ?? []);
      else setError(data.error || "Failed to fetch Base CVs");
    } catch {
      if (!controller.signal.aborted) {
        setError("An error occurred while fetching Base CVs");
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProfiles();
    return () => fetchAbortRef.current?.abort();
  }, [fetchProfiles]);

  useDataSync(() => {
    void fetchProfiles();
  });

  const handleLoadSample = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      if (!res.ok) throw new Error();
      setToast({ message: "Sample Base CV loaded", severity: "success" });
      await fetchProfiles();
    } catch {
      setToast({ message: "Failed to load sample data", severity: "error" });
    } finally {
      setSeeding(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingProfile) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/profiles/${deletingProfile.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setProfiles((list) => list.filter((p) => p.id !== deletingProfile.id));
      setToast({ message: "Base CV deleted", severity: "success" });
      setDeletingProfile(null);
    } catch {
      setToast({ message: "Failed to delete Base CV", severity: "error" });
    } finally {
      setDeleting(false);
    }
  };

  const jobCount = deletingProfile?._count?.JobApplications ?? 0;

  return (
    <PageContainer>
      <PageHeader
        title="Base CVs"
        subtitle="Pick a Base CV to manage its applications, or edit your foundational resume."
        actions={
          <Button
            variant="contained"
            startIcon={<CloudUploadOutlinedIcon />}
            onClick={() => {
              setPickedFile(null);
              setCreateDialogOpen(true);
            }}
          >
            Upload Base CV
          </Button>
        }
      />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={<Button onClick={fetchProfiles}>Retry</Button>}
        >
          {error}
        </Alert>
      )}

      <BaseCvGridSection
        profiles={profiles}
        loading={loading}
        seeding={seeding}
        onOpenJobs={(id) => router.push(`/profiles/${id}/jobs`)}
        onEditProfile={(id) => router.push(`/profiles/${id}/edit`)}
        onNewJob={(p) => setNewJobProfileId(p.id)}
        onDeleteProfile={setDeletingProfile}
        onFilePicked={(file) => {
          setPickedFile(file);
          setCreateDialogOpen(true);
        }}
        onOpenUpload={() => {
          setPickedFile(null);
          setCreateDialogOpen(true);
        }}
        onLoadSample={handleLoadSample}
      />

      <CreateProfileDialog
        open={createDialogOpen}
        initialFile={pickedFile}
        onClose={() => {
          setCreateDialogOpen(false);
          setPickedFile(null);
        }}
      />

      <NewJobDialog
        open={Boolean(newJobProfileId)}
        profileId={newJobProfileId ?? ""}
        onClose={(success, created, usedProfileId) => {
          const pid = usedProfileId ?? newJobProfileId;
          setNewJobProfileId(null);
          if (success && created && pid) router.push(`/profiles/${pid}/jobs/${created.id}/cv`);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingProfile)}
        title="Delete Base CV?"
        message={
          deletingProfile && (
            <>
              <strong>{deletingProfile.name}</strong>
              {jobCount > 0
                ? ` and its ${jobCount} job application${jobCount === 1 ? "" : "s"} will be permanently deleted.`
                : " will be permanently deleted."}
            </>
          )
        }
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeletingProfile(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </PageContainer>
  );
}
