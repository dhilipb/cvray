"use client";

import React, { use, useEffect, useState } from "react";
import { Alert, Box, Button, Skeleton, Stack } from "@mui/material";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/cv/ConfirmDialog";
import CVWizard from "@/components/cv/CVWizard";
import { Toast } from "@/components/cv/Toast";
import { useTerminal } from "@/components/terminal/TerminalContext";
import { EditProfileHeader } from "./_components/EditProfileHeader";
import { useProfileEditor } from "./_components/useProfileEditor";

/* --------- Dynamic PDF Preview --------- */

const PreviewStep = dynamic(() => import("@/components/cv/wizard/PreviewStep"), {
  ssr: false,
  loading: () => <Skeleton variant="rounded" height={480} />,
});

/* --------- ProfileEditPage Component --------- */

export default function ProfileEditPage({ params }: { params: Promise<{ profileId: string }> }) {
  const router = useRouter();
  const { profileId } = use(params);
  const { sendCommand, updatePageContext } = useTerminal();

  const [view, setView] = useState<"preview" | "edit">("preview");
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);

  const {
    loading,
    saving,
    loadError,
    toast,
    setToast,
    dirty,
    version,
    current,
    wizardData,
    refetch,
    handleChange,
    handleSave,
  } = useProfileEditor(profileId);

  useEffect(() => {
    updatePageContext({
      route: `/profiles/${profileId}/edit`,
      profileId,
      profileName: wizardData.profileName || null,
    });
  }, [updatePageContext, profileId, wizardData.profileName]);

  const goBack = () => {
    if (dirty) {
      setConfirmLeaveOpen(true);
      return;
    }
    router.push(`/profiles/${profileId}/jobs`);
  };

  return (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}>
      <EditProfileHeader
        profileName={wizardData.profileName ?? ""}
        dirty={dirty}
        view={view}
        onViewChange={setView}
        onBack={goBack}
        onAskAi={() =>
          sendCommand(
            `Inspect my Base CV profile ${profileId} with \`cvray cv get --profile ${profileId}\` and help me tighten the summary and experience bullets.`,
          )
        }
      />

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          p: view === "preview" && !loading && !loadError ? 0 : 2,
          overflow: "hidden",
        }}
      >
        {loading ? (
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={48} />
            <Skeleton variant="rounded" height={360} />
          </Stack>
        ) : loadError ? (
          <Alert
            severity="error"
            action={
              <Stack direction="row" spacing={1}>
                <Button color="inherit" size="small" onClick={refetch}>
                  Retry
                </Button>
                <Button color="inherit" size="small" onClick={() => router.push("/")}>
                  Back
                </Button>
              </Stack>
            }
          >
            {loadError}
          </Alert>
        ) : (
          <>
            <Box
              sx={{
                display: view === "edit" ? "block" : "none",
                overflowY: "auto",
                flex: 1,
                maxWidth: 960,
                width: "100%",
                mx: "auto",
              }}
            >
              <CVWizard
                key={`${profileId}-${version}`}
                initialData={wizardData}
                onSave={handleSave}
                onChange={handleChange}
                saving={saving}
                showMetadataStep
                title=""
              />
            </Box>
            {view === "preview" && (
              <Box sx={{ flex: 1, minHeight: 0 }}>
                <PreviewStep key={version} data={current ?? wizardData} fill />
              </Box>
            )}
          </>
        )}
      </Box>

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Discard unsaved changes?"
        message="You have unsaved edits to your Base CV. Leaving now will discard them."
        confirmLabel="Leave without saving"
        destructive
        onConfirm={() => {
          setConfirmLeaveOpen(false);
          router.push(`/profiles/${profileId}/jobs`);
        }}
        onClose={() => setConfirmLeaveOpen(false)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </Box>
  );
}
