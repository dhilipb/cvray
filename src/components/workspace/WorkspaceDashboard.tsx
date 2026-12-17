"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import AddIcon from "@mui/icons-material/Add";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { useTerminal } from "@/components/terminal/TerminalContext";
import type { ProfileWithCount } from "@/components/cv/ProfileCard";
import { CreateProfileDialog } from "@/components/cv/CreateProfileDialog";
import { NewJobDialog } from "@/components/cv/NewJobDialog";
import { ConfirmDialog } from "@/components/cv/ConfirmDialog";
import { Toast } from "@/components/cv/Toast";
import { TOKENS } from "@/theme";
import { DashboardMetrics } from "./DashboardMetrics";
import { RecentApplications } from "./RecentApplications";
import { BaseCvGridSection } from "./BaseCvGridSection";
import { useWorkspaceData } from "./useWorkspaceData";

/* --------- WorkspaceDashboard Component --------- */

export function WorkspaceDashboard() {
  const router = useRouter();
  const { sendCommand, updatePageContext } = useTerminal();
  const {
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
  } = useWorkspaceData();

  const [uploadOpen, setUploadOpen] = useState(false);
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [newJobProfileId, setNewJobProfileId] = useState<string | null>(null);
  const [deletingProfile, setDeletingProfile] = useState<ProfileWithCount | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    updatePageContext({ route: "/" });
  }, [updatePageContext]);

  let interviewingCount = 0;
  let offerCount = 0;
  for (let i = 0; i < applications.length; i += 1) {
    if (applications[i].status === "Interviewing") interviewingCount += 1;
    if (applications[i].status === "Offer") offerCount += 1;
  }

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3 }, py: 2.5 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ justifyContent: "space-between", alignItems: { sm: "center" }, mb: 2.5 }}
      >
        <Box>
          <Typography
            variant="h5"
            component="h1"
            sx={{ fontWeight: 700, color: TOKENS.inkPrimary }}
          >
            Workspace
          </Typography>
          <Typography variant="body2" sx={{ color: TOKENS.inkSecondary }}>
            Maintain your Base CV, then branch and tailor a role-specific CV for each job
            application.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
          <Button
            size="small"
            variant="contained"
            startIcon={<CloudUploadIcon />}
            onClick={() => {
              setPickedFile(null);
              setUploadOpen(true);
            }}
          >
            Upload Base CV
          </Button>
          {profiles.length > 0 && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => setNewJobProfileId(profiles[0].id)}
            >
              New Job Application
            </Button>
          )}
          <Button
            size="small"
            variant="outlined"
            startIcon={<AutoAwesomeOutlinedIcon />}
            onClick={() => sendCommand("cvray status")}
          >
            Open AI
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} action={<Button onClick={fetchAll}>Retry</Button>}>
          {error}
        </Alert>
      )}

      <Stack spacing={3}>
        <DashboardMetrics
          profileCount={profiles.length}
          applicationCount={applications.length}
          interviewingCount={interviewingCount}
          offerCount={offerCount}
          loading={loading}
        />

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
            setUploadOpen(true);
          }}
          onOpenUpload={() => {
            setPickedFile(null);
            setUploadOpen(true);
          }}
          onLoadSample={() => void handleLoadSample()}
        />

        <RecentApplications
          applications={applications}
          loading={loading}
          onOpenJob={(pid, jid) => router.push(`/profiles/${pid}/jobs/${jid}/cv`)}
        />
      </Stack>

      <CreateProfileDialog
        open={uploadOpen}
        initialFile={pickedFile}
        onClose={() => {
          setUploadOpen(false);
          setPickedFile(null);
        }}
      />

      <NewJobDialog
        open={Boolean(newJobProfileId)}
        profileId={newJobProfileId ?? ""}
        profiles={profiles.map((p) => ({ id: p.id, name: p.name }))}
        onClose={(success, created, usedProfileId) => {
          const target = usedProfileId ?? newJobProfileId;
          setNewJobProfileId(null);
          if (success && created && target)
            router.push(`/profiles/${target}/jobs/${created.id}/cv`);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingProfile)}
        title="Delete Base CV?"
        message={
          deletingProfile && (
            <>
              <strong>{deletingProfile.name}</strong> and its job applications will be permanently
              deleted.
            </>
          )
        }
        loading={deleting}
        onConfirm={async () => {
          if (!deletingProfile) return;
          setDeleting(true);
          const ok = await deleteProfile(deletingProfile.id);
          setDeleting(false);
          if (ok) setDeletingProfile(null);
        }}
        onClose={() => setDeletingProfile(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </Box>
  );
}
