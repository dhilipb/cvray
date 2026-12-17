"use client";

import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import { useTerminal } from "@/components/terminal/TerminalContext";
import { NewJobDialog } from "@/components/cv/NewJobDialog";
import { CreateProfileDialog } from "@/components/cv/CreateProfileDialog";
import { ConfirmDialog } from "@/components/cv/ConfirmDialog";
import { Toast } from "@/components/cv/Toast";
import { countJobStatuses, filterAndSortJobs, type Job } from "@/components/cv/jobUtils";
import { TOKENS } from "@/theme";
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

  const counts = useMemo(
    () => countJobStatuses(applications, profileFilter),
    [applications, profileFilter],
  );
  const deferredQuery = useDeferredValue(searchQuery);
  const filtered = useMemo(
    () =>
      filterAndSortJobs(applications, {
        statusFilter,
        query: deferredQuery,
        sortBy,
        profileFilter,
      }),
    [applications, profileFilter, statusFilter, deferredQuery, sortBy],
  );

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3 }, py: 2.5 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 2 }}
      >
        <Box>
          <Typography
            variant="h5"
            component="h1"
            sx={{ fontWeight: 700, color: TOKENS.inkPrimary }}
          >
            Applications
          </Typography>
          <Typography variant="body2" sx={{ color: TOKENS.inkSecondary }}>
            Track every job position across your Base CVs and open each role&apos;s tailored CV.
          </Typography>
        </Box>
        {profiles.length === 0 ? (
          <Button
            size="small"
            variant="contained"
            startIcon={<CloudUploadIcon />}
            onClick={() => setUploadDialogOpen(true)}
          >
            Upload Base CV First
          </Button>
        ) : (
          <Button
            size="small"
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditingJob(null);
              setJobDialogOpen(true);
            }}
          >
            New Application
          </Button>
        )}
      </Stack>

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
          profiles={profiles.map((p) => ({ id: p.id, name: p.name }))}
          profileFilter={profileFilter}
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
        onOpenJob={(j) =>
          j.userProfileId && router.push(`/profiles/${j.userProfileId}/jobs/${j.id}/cv`)
        }
        onStatusChange={handleStatusChange}
        onEdit={(j) => {
          setEditingJob(j);
          setJobDialogOpen(true);
        }}
        onDuplicate={handleDuplicate}
        onDelete={setDeletingJob}
      />

      <NewJobDialog
        open={jobDialogOpen}
        profileId={editingJob?.userProfileId ?? profiles[0]?.id ?? ""}
        profiles={profiles.map((p) => ({ id: p.id, name: p.name }))}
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
    </Box>
  );
}
