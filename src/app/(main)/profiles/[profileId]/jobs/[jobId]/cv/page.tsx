"use client";

import React, { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Box, Button, CircularProgress, Stack } from "@mui/material";
import { useRouter } from "next/navigation";
import { computeAtsMatch, cvToPlainText } from "@/lib/cv/ats";
import { buildPdfFileName } from "@/lib/cv/filename";
import { parseCv } from "@/lib/cv/mutations";
import { ConfirmDialog } from "@/components/cv/ConfirmDialog";
import type { WizardData } from "@/components/cv/CVWizard";
import { Toast, type ToastState } from "@/components/cv/Toast";
import { useTerminal } from "@/components/terminal/TerminalContext";
import { TOKENS } from "@/theme";
import { CvStyleToolbar } from "./_components/CvStyleToolbar";
import { CvTabContent } from "./_components/CvTabContent";
import { CvTabsBar } from "./_components/CvTabsBar";
import { CvTopBar } from "./_components/CvTopBar";
import { useJobCvEditor } from "./_components/useJobCvEditor";

/* --------- JobCVPage Component --------- */

export default function JobCVPage({
  params,
}: {
  params: Promise<{ profileId: string; jobId: string }>;
}) {
  const router = useRouter();
  const { profileId, jobId } = use(params);
  const { sendCommand, updatePageContext } = useTerminal();

  const [tabValue, setTabValue] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const tailorTriggeredRef = useRef(false);

  const editor = useJobCvEditor(profileId, jobId);
  const {
    job,
    setJob,
    loading,
    error,
    localCvData,
    cvRef,
    history,
    saveStatus,
    syncVersion,
    refetch,
    save,
    commit,
  } = editor;

  useEffect(() => {
    updatePageContext({
      route: `/profiles/${profileId}/jobs/${jobId}/cv`,
      profileId,
      profileName: job?.userProfile?.name ?? null,
      jobId,
      jobRole: job?.role ?? null,
      jobCompany: job?.company ?? null,
    });
  }, [updatePageContext, profileId, jobId, job?.role, job?.company, job?.userProfile?.name]);

  const askCli = useCallback(
    (prompt: string) => {
      void save();
      sendCommand(prompt);
    },
    [save, sendCommand],
  );

  useEffect(() => {
    if (
      tailorTriggeredRef.current ||
      loading ||
      !job ||
      new URLSearchParams(window.location.search).get("tailor") !== "1"
    ) {
      return;
    }
    tailorTriggeredRef.current = true;
    router.replace(`/profiles/${profileId}/jobs/${jobId}/cv`);
    askCli(
      `Tailor job ${jobId} (${job.role} at ${job.company}) to match its job description using \`cvray cv mutate\`. Keep all experience truthful.`,
    );
  }, [loading, job, router, profileId, jobId, askCli]);

  // Scope ATS recomputation to plain CV text so cover-letter/layout edits don't rescore.
  const cvPlainText = useMemo(() => (localCvData ? cvToPlainText(localCvData) : ""), [localCvData]);
  const ats = useMemo(
    () =>
      localCvData && cvPlainText && job?.jobDescription?.trim()
        ? computeAtsMatch(localCvData, job.jobDescription)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cvPlainText, job?.jobDescription],
  );

  const onCoverLetterChange = useCallback(
    (text: string) =>
      cvRef.current && commit({ ...cvRef.current, coverLetter: text }, "Cover letter edit"),
    [cvRef, commit],
  );

  const handleBack = useCallback(async () => {
    await save();
    router.push(`/profiles/${profileId}/jobs`);
  }, [save, router, profileId]);

  const handleConfirmReset = useCallback(() => {
    setConfirmResetOpen(false);
    if (!job) return;
    const base = parseCv(job.userProfile.parsedProfileJson);
    if (!base) {
      setToast({ message: "Base CV data is missing or invalid.", severity: "error" });
      return;
    }
    commit(base, "Reset to Base CV", true);
    setToast({ message: "Tailored CV reset to Base CV", severity: "info" });
  }, [job, commit]);

  const wizardData = useMemo(() => localCvData as WizardData | null, [localCvData]);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert
          severity="error"
          action={
            <Stack direction="row" spacing={1}>
              <Button size="small" color="inherit" onClick={refetch}>
                Retry
              </Button>
              <Button size="small" onClick={() => router.push(`/profiles/${profileId}/jobs`)}>
                Back
              </Button>
            </Stack>
          }
        >
          {error}
        </Alert>
      </Box>
    );
  }
  if (!localCvData || !job) return null;

  const showToolbar = tabValue === 0 || tabValue === 1;
  const lastChange = history[history.length - 1];

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const { downloadPdf } = await import("@/components/cv/PdfPreview");
      const name = buildPdfFileName(
        [localCvData.name, job.company, job.role],
        tabValue === 0 ? "CV" : "Cover_Letter",
      );
      await downloadPdf(tabValue === 0 ? "cv" : "letter", localCvData, name);
    } catch {
      setToast({
        message: "Failed to generate PDF. Check network connectivity for fonts and retry.",
        severity: "error",
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        bgcolor: TOKENS.canvas,
      }}
    >
      <CvTopBar
        role={job.role}
        company={job.company}
        atsScore={ats?.score ?? null}
        saveStatus={saveStatus}
        lastUndoLabel={lastChange?.label ?? null}
        onBack={() => void handleBack()}
        onOpenTailoring={() => setTabValue(2)}
        onRetrySave={() => void save()}
        onUndo={editor.undo}
        onReset={() => setConfirmResetOpen(true)}
        onTailorInCli={() =>
          askCli(
            `Inspect job ${jobId} (${job.role} at ${job.company}) with \`cvray cv get --job ${jobId}\` and tailor the CV to the job description via \`cvray cv mutate\`. Keep all claims truthful.`,
          )
        }
      />

      <CvTabsBar value={tabValue} onChange={setTabValue} />

      {showToolbar && (
        <CvStyleToolbar
          downloading={downloading}
          downloadLabel={tabValue === 0 ? "Download CV" : "Download Letter"}
          onDownload={() => void handleDownload()}
        />
      )}

      <CvTabContent
        tabValue={tabValue}
        profileId={profileId}
        jobId={jobId}
        job={job}
        cvData={localCvData}
        wizardData={wizardData}
        ats={ats}
        saving={saveStatus === "saving"}
        syncVersion={syncVersion}
        onCoverLetterChange={onCoverLetterChange}
        onAskCli={askCli}
        onCommit={commit}
        onError={(message) => setToast({ message, severity: "error" })}
        onJobUpdate={(j) => setJob((prev) => (prev ? { ...prev, ...j } : prev))}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset tailored CV?"
        message="This replaces the current job's tailored CV with your Base CV. You can undo this with Ctrl/Cmd+Z."
        confirmLabel="Reset to Base CV"
        destructive={false}
        onConfirm={handleConfirmReset}
        onClose={() => setConfirmResetOpen(false)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </Box>
  );
}
