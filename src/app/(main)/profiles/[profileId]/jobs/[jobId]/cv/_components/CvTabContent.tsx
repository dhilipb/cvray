"use client";

import React, { useMemo } from "react";
import { Alert, Box, CircularProgress } from "@mui/material";
import dynamic from "next/dynamic";
import { parseCv } from "@/lib/cv/mutations";
import type { AtsResult } from "@/lib/cv/ats";
import type { CVData } from "@/lib/types";
import CVWizard, { type WizardData } from "@/components/cv/CVWizard";
import { TOKENS } from "@/theme";
import { CoverLetterEditor } from "./CoverLetterEditor";
import { TailoringPanel } from "./TailoringPanel";
import { JobDetailsTab, type JobWithProfile } from "./JobDetailsTab";

/* --------- Dynamic PDF Preview --------- */

const PdfPreview = dynamic(() => import("@/components/cv/PdfPreview"), {
  ssr: false,
  loading: () => (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100%",
        minHeight: 400,
        width: "100%",
        bgcolor: TOKENS.canvas,
      }}
    >
      <CircularProgress size={28} />
    </Box>
  ),
});

/* --------- Types --------- */

interface CvTabContentProps {
  tabValue: number;
  profileId: string;
  jobId: string;
  job: JobWithProfile;
  cvData: CVData;
  wizardData: WizardData | null;
  ats: AtsResult | null;
  saving: boolean;
  syncVersion: number;
  onCoverLetterChange: (text: string) => void;
  onAskCli: (prompt: string) => void;
  onCommit: (next: CVData, label: string) => void;
  onError: (message: string) => void;
  onJobUpdate: (patch: Partial<JobWithProfile>) => void;
}

/* --------- CvTabContent Component --------- */

export function CvTabContent({
  tabValue,
  profileId,
  jobId,
  job,
  cvData,
  wizardData,
  ats,
  saving,
  syncVersion,
  onCoverLetterChange,
  onAskCli,
  onCommit,
  onError,
  onJobUpdate,
}: CvTabContentProps) {
  const originalCv = useMemo(
    () => parseCv(job.userProfile.parsedProfileJson),
    [job.userProfile.parsedProfileJson],
  );
  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        justifyContent: "center",
        overflow: "auto",
        bgcolor: TOKENS.canvas,
      }}
    >
      {tabValue === 0 && <PdfPreview kind="cv" data={cvData} />}

      {tabValue === 1 && (
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", lg: "row" },
            width: "100%",
            height: "100%",
          }}
        >
          <Box
            sx={{
              width: { xs: "100%", lg: "42%" },
              bgcolor: TOKENS.surface1,
              borderRight: { lg: `1px solid ${TOKENS.border}` },
              overflow: "auto",
            }}
          >
            <CoverLetterEditor
              value={cvData.coverLetter || ""}
              onChange={onCoverLetterChange}
              onGenerate={() =>
                onAskCli(
                  cvData.coverLetter
                    ? `Refine the cover letter for job ${jobId} (${job.role} at ${job.company}) via \`cvray cv mutate\`.`
                    : `Write a concise tailored cover letter for job ${jobId} (${job.role} at ${job.company}) and save it via \`cvray cv mutate\`.`,
                )
              }
            />
          </Box>
          <Box sx={{ flexGrow: 1, minHeight: 500 }}>
            <PdfPreview kind="letter" data={cvData} />
          </Box>
        </Box>
      )}

      {tabValue === 2 && (
        <TailoringPanel
          cv={cvData}
          ats={ats}
          onAskAi={onAskCli}
          onChange={(cv) => onCommit(cv, "Section layout change")}
        />
      )}

      {tabValue === 3 && wizardData && (
        <Box sx={{ width: "100%", maxWidth: 960, p: 2 }}>
          <CVWizard
            key={`${jobId}-${syncVersion}`}
            initialData={wizardData}
            title="Edit Tailored CV"
            saving={saving}
            onSave={async (data) => {
              const { profileName: _n, profileDescription: _d, ...rest } = data;
              const cv = parseCv(rest);
              if (cv) {
                onCommit(cv, "Manual edit");
              } else {
                onError("Could not save: CV data is invalid or exceeds size limit.");
              }
            }}
          />
        </Box>
      )}

      {tabValue === 4 && (
        <JobDetailsTab job={job} profileId={profileId} jobId={jobId} onUpdate={onJobUpdate} />
      )}

      {tabValue === 5 &&
        (originalCv ? (
          <PdfPreview kind="cv" data={originalCv} />
        ) : (
          <Alert severity="info" sx={{ m: 2, alignSelf: "flex-start" }}>
            No Base CV found for this profile.
          </Alert>
        ))}
    </Box>
  );
}
