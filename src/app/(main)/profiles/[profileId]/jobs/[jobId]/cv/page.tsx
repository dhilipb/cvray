"use client";

import React, { useState, useEffect, use, useCallback, useMemo } from "react";
import { Box, Button, CircularProgress, Alert } from "@mui/material";
import { useRouter } from "next/navigation";
import { parseCv } from "@/lib/cv/mutations";
import { computeAtsMatch } from "@/lib/cv/ats";
import { buildPdfFileName } from "@/lib/cv/filename";
import { useTerminal } from "@/components/terminal/TerminalContext";
import type { WizardData } from "@/components/cv/CVWizard";
import { COLOR_THEMES, DEFAULT_THEME, type ThemeId } from "@/components/cv/templates/themes";
import { TOKENS } from "@/theme";
import { CvTopBar } from "./_components/CvTopBar";
import { CV_TEMPLATES, CvStyleToolbar, type TemplateId } from "./_components/CvStyleToolbar";
import { CvTabContent } from "./_components/CvTabContent";
import { CvTabsBar } from "./_components/CvTabsBar";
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

  const editor = useJobCvEditor(profileId, jobId);
  const { job, setJob, loading, error, localCvData, cvRef, history, saveStatus, save, commit } =
    editor;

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
    if (loading || !job || new URLSearchParams(window.location.search).get("tailor") !== "1")
      return;
    router.replace(`/profiles/${profileId}/jobs/${jobId}/cv`);
    askCli(
      `Tailor job ${jobId} (${job.role} at ${job.company}) to match its job description using \`cvray cv mutate\`. Keep all experience truthful.`,
    );
  }, [loading, job, router, profileId, jobId, askCli]);

  const ats = useMemo(
    () =>
      localCvData && job?.jobDescription?.trim()
        ? computeAtsMatch(localCvData, job.jobDescription)
        : null,
    [localCvData, job?.jobDescription],
  );

  const onCoverLetterChange = useCallback(
    (text: string) =>
      cvRef.current && commit({ ...cvRef.current, coverLetter: text }, "Cover letter edit"),
    [cvRef, commit],
  );

  const wizardData = useMemo(() => localCvData as WizardData | null, [localCvData]);

  if (loading)
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
        <CircularProgress size={28} />
      </Box>
    );
  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert
          severity="error"
          action={
            <Button size="small" onClick={() => router.push(`/profiles/${profileId}/jobs`)}>
              Back
            </Button>
          }
        >
          {error}
        </Alert>
      </Box>
    );
  }
  if (!localCvData || !job) return null;

  const templateId: TemplateId =
    localCvData.templateId && localCvData.templateId in CV_TEMPLATES
      ? (localCvData.templateId as TemplateId)
      : "modern";
  const themeId: ThemeId =
    localCvData.themeId && localCvData.themeId in COLOR_THEMES
      ? localCvData.themeId
      : DEFAULT_THEME;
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
        onBack={() => router.push(`/profiles/${profileId}/jobs`)}
        onOpenTailoring={() => setTabValue(2)}
        onRetrySave={() => void save()}
        onUndo={editor.undo}
        onReset={() => {
          const base = parseCv(job.userProfile.parsedProfileJson);
          if (base && window.confirm("Reset this tailored CV back to your Base CV? (Undoable)"))
            commit(base, "Reset to Base CV");
        }}
        onTailorInCli={() =>
          askCli(
            `Inspect job ${jobId} (${job.role} at ${job.company}) with \`cvray cv get --job ${jobId}\` and tailor the CV to the job description via \`cvray cv mutate\`. Keep all claims truthful.`,
          )
        }
      />

      <CvTabsBar value={tabValue} onChange={setTabValue} />

      {showToolbar && (
        <CvStyleToolbar
          templateId={templateId}
          themeId={themeId}
          downloading={downloading}
          downloadLabel={tabValue === 0 ? "Download CV" : "Download Letter"}
          onTemplateChange={(id) => commit({ ...localCvData, templateId: id }, "Template change")}
          onThemeChange={(id) => commit({ ...localCvData, themeId: id }, "Color change")}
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
        onCoverLetterChange={onCoverLetterChange}
        onAskCli={askCli}
        onCommit={commit}
        onJobUpdate={(j) => setJob((prev) => (prev ? { ...prev, ...j } : prev))}
      />
    </Box>
  );
}
