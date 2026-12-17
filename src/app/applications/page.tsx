"use client";

import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import { useTerminal } from "@/components/terminal/TerminalContext";
import { NewJobDialog } from "@/components/cv/NewJobDialog";
import { CreateProfileDialog } from "@/components/cv/CreateProfileDialog";
import { ConfirmDialog } from "@/components/cv/ConfirmDialog";
import { Toast } from "@/components/cv/Toast";
import { countJobStatuses, filterAndSortJobs, type Job } from "@/components/cv/jobUtils";
import { PageContainer, PageHeader } from "@/components/layout/Page";
import { ApplicationsFilterBar } from "./_components/ApplicationsFilterBar";
import { ApplicationsList } from "./_components/ApplicationsList";
import { useApplicationsData } from "./_components/useApplicationsData";

/* --------- ApplicationsPage Component --------- */

export default function ApplicationsPage() {
  const router = useRouter();
  const { updatePageContext } = useTerminal();
  const {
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
  } = useApplicationsData();

  const [statusFilter, setStatusFilter] = useState("All");
  const [profileFilter, setProfileFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const [jobDialogOpen, setJobDialogOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [deletingJob, setDeletingJob] = useState<Job | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    updatePageContext({ route: "/applications" });
  }, [updatePageContext]);

  const profileOptions = useMemo(() => {
    const opts: Array<{ id: string; name: string }> = [];
    for (let i = 0; i < profiles.length; i += 1) {
      opts.push({ id: profiles[i].id, name: profiles[i].name });
    }
    return opts;
  }, [profiles]);

  // Reset stale profile filter if the filtered profile was deleted externally via SSE.
  const effectiveProfileFilter =
    profileFilter === "all" || profiles.some((p) => p.id === profileFilter) ? profileFilter : "all";

  const counts = useMemo(
    () => countJobStatuses(applications, effectiveProfileFilter),
    [applications, effectiveProfileFilter],
  );
  const deferredQuery = useDeferredValue(searchQuery);
  const filtered = useMemo(
    () =>
      filterAndSortJobs(applications, {
        statusFilter,
        query: deferredQuery,
        sortBy,
        profileFilter: effectiveProfileFilter,
      }),
    [applications, effectiveProfileFilter, statusFilter, deferredQuery, sortBy],
  );

  const handleOpenJob = useCallback(
    (j: Job) => {
      if (j.userProfileId) router.push(`/profiles/${j.userProfileId}/jobs/${j.id}/cv`);
    },
    [router],
  );

  const handleEditJob = useCallback((j: Job) => {
    setEditingJob(j);
    setJobDialogOpen(true);
  }, []);

  return (
    <PageContainer>
      <PageHeader
        title="Applications"
        subtitle="Every role across your Base CVs, with its tailored CV one click away."
        actions={
          loading ? null : profiles.length === 0 ? (
            <Button
              variant="contained"
              startIcon={<CloudUploadOutlinedIcon />}
              onClick={() => setUploadDialogOpen(true)}
            >
              Upload a Base CV first
            </Button>
          ) : (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setEditingJob(null);
                setJobDialogOpen(true);
              }}
            >
              New application
            </Button>
          )
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} action={<Button onClick={fetchAll}>Retry</Button>}>
          {error}
        </Alert>
      )}

      {!loading && applications.length > 0 && (
        <ApplicationsFilterBar
          counts={counts}
          statusFilter={statusFilter}
          onStatusFilter={setStatusFilter}
          searchQuery={searchQuery}
          onSearchQuery={setSearchQuery}
          sortBy={sortBy}
          onSortBy={setSortBy}
          profiles={profileOptions}
          profileFilter={effectiveProfileFilter}
          onProfileFilter={setProfileFilter}
        />
      )}

      <ApplicationsList
        loading={loading}
        totalCount={applications.length}
        jobs={filtered}
        showProfileBadge
        skeletonCount={4}
        emptyMessage="No job applications tracked yet."
        filteredEmptyMessage="No applications match the active filters."
        onClearFilters={() => {
          setSearchQuery("");
          setStatusFilter("All");
          setProfileFilter("all");
        }}
        onOpenJob={handleOpenJob}
        onStatusChange={handleStatusChange}
        onEdit={handleEditJob}
        onDuplicate={handleDuplicate}
        onDelete={setDeletingJob}
      />

      <NewJobDialog
        open={jobDialogOpen}
        profileId={editingJob?.userProfileId ?? profiles[0]?.id ?? ""}
        profiles={profileOptions}
        job={editingJob}
        onClose={(success, created, usedProfileId) => {
          setJobDialogOpen(false);
          if (success && !editingJob && created && usedProfileId)
            router.push(`/profiles/${usedProfileId}/jobs/${created.id}/cv`);
          else if (success) {
            setToast({ message: "Application updated", severity: "success" });
            void fetchAll();
          }
        }}
      />

      <CreateProfileDialog open={uploadDialogOpen} onClose={() => setUploadDialogOpen(false)} />

      <ConfirmDialog
        open={Boolean(deletingJob)}
        title="Delete application?"
        message={
          deletingJob && (
            <>
              <strong>{deletingJob.role}</strong> at <strong>{deletingJob.company}</strong> will be
              permanently deleted.
            </>
          )
        }
        loading={deleting}
        onConfirm={async () => {
          if (!deletingJob) return;
          setDeleting(true);
          const ok = await deleteJob(deletingJob);
          setDeleting(false);
          if (ok) setDeletingJob(null);
        }}
        onClose={() => setDeletingJob(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </PageContainer>
  );
}
