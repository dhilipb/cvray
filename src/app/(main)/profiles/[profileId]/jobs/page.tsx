"use client";

import React, { useCallback, useDeferredValue, useEffect, useMemo, useState, use } from "react";
import { Button, Alert } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useRouter } from "next/navigation";
import { useTerminal } from "@/components/terminal/TerminalContext";
import { PageContainer } from "@/components/layout/Page";
import { NewJobDialog } from "@/components/cv/NewJobDialog";
import { ConfirmDialog } from "@/components/cv/ConfirmDialog";
import { Toast } from "@/components/cv/Toast";
import { countJobStatuses, filterAndSortJobs, type Job } from "@/components/cv/jobUtils";
import { ApplicationsFilterBar } from "@/app/applications/_components/ApplicationsFilterBar";
import { ApplicationsList } from "@/app/applications/_components/ApplicationsList";
import { BaseCvTab } from "./_components/BaseCvTab";
import { JobsHeader } from "./_components/JobsHeader";
import { useProfileJobs } from "./_components/useProfileJobs";

/* --------- JobsPage Component --------- */

export default function JobsPage({ params }: { params: Promise<{ profileId: string }> }) {
  const router = useRouter();
  const { profileId } = use(params);
  const { sendCommand, updatePageContext } = useTerminal();

  const {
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
  } = useProfileJobs(profileId);

  const [tab, setTab] = useState<"jobs" | "cv">("cv");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [deletingJob, setDeletingJob] = useState<Job | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    updatePageContext({
      route: `/profiles/${profileId}/jobs`,
      profileId,
      profileName: profileName || null,
    });
  }, [updatePageContext, profileId, profileName]);

  const counts = useMemo(() => countJobStatuses(jobs), [jobs]);
  const deferredQuery = useDeferredValue(searchQuery);
  const filteredJobs = useMemo(
    () => filterAndSortJobs(jobs, { statusFilter, query: deferredQuery, sortBy }),
    [jobs, deferredQuery, statusFilter, sortBy],
  );

  const handleOpenJob = useCallback(
    (j: Job) => {
      router.push(`/profiles/${profileId}/jobs/${j.id}/cv`);
    },
    [router, profileId],
  );

  const handleEditJob = useCallback((j: Job) => {
    setEditingJob(j);
    setDialogOpen(true);
  }, []);

  return (
    <PageContainer fill={tab === "cv"}>
      <JobsHeader
        profileName={profileName}
        jobCount={jobs.length}
        tab={tab}
        onTabChange={setTab}
        onBack={() => router.push("/")}
        onAskAi={() =>
          sendCommand(
            `Review my Base CV profile ${profileId} and suggest improvements across my active job applications.`,
          )
        }
        onEditCv={() => router.push(`/profiles/${profileId}/edit`)}
        onTrackJob={() => {
          setEditingJob(null);
          setDialogOpen(true);
        }}
      />

      {tab === "cv" ? (
        <BaseCvTab cv={cv} cvError={cvError} />
      ) : (
        <>
          {error && (
            <Alert
              severity="error"
              sx={{ mb: 2 }}
              action={<Button onClick={fetchAll}>Retry</Button>}
            >
              {error}
            </Alert>
          )}
          {!loading && jobs.length > 0 && (
            <ApplicationsFilterBar
              counts={counts}
              statusFilter={statusFilter}
              onStatusFilter={setStatusFilter}
              searchQuery={searchQuery}
              onSearchQuery={setSearchQuery}
              sortBy={sortBy}
              onSortBy={setSortBy}
            />
          )}
          <ApplicationsList
            loading={loading}
            totalCount={jobs.length}
            jobs={filteredJobs}
            emptyMessage="No job applications tracked for this Base CV yet. Add a job position to create a tailored CV copy."
            filteredEmptyMessage="No applications match your current filters."
            emptyAction={
              <Button
                size="small"
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => {
                  setEditingJob(null);
                  setDialogOpen(true);
                }}
              >
                Track your first job
              </Button>
            }
            onClearFilters={() => {
              setSearchQuery("");
              setStatusFilter("All");
            }}
            onOpenJob={handleOpenJob}
            onStatusChange={handleStatusChange}
            onEdit={handleEditJob}
            onDuplicate={handleDuplicate}
            onDelete={setDeletingJob}
          />
        </>
      )}

      <NewJobDialog
        open={dialogOpen}
        profileId={profileId}
        job={editingJob}
        onClose={(success, created) => {
          setDialogOpen(false);
          if (success && !editingJob && created)
            router.push(`/profiles/${profileId}/jobs/${created.id}/cv`);
          else if (success) {
            setToast({ message: "Application updated", severity: "success" });
            void fetchAll();
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingJob)}
        title="Delete application?"
        message={
          deletingJob && (
            <>
              <strong>{deletingJob.role}</strong> at <strong>{deletingJob.company}</strong> and its
              tailored CV will be permanently deleted.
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
