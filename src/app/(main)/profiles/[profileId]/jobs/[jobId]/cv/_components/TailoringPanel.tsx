"use client";

import React from "react";
import { Box, Chip, LinearProgress, Paper, Typography } from "@mui/material";
import type { CVData } from "@/lib/types";
import type { AtsResult } from "@/lib/cv/ats";
import { TOKENS } from "@/theme";
import { SectionLayoutCard } from "./SectionLayoutCard";

/* --------- Types --------- */

interface Props {
  cv: CVData;
  ats: AtsResult | null;
  onChange: (cv: CVData) => void;
  onAskAi: (prompt: string) => void;
  disabled?: boolean;
}

/* --------- TailoringPanel Component --------- */

export function TailoringPanel({ cv, ats, onChange, onAskAi, disabled }: Props) {
  const scoreColor = !ats
    ? "primary"
    : ats.score >= 70
      ? "success"
      : ats.score >= 40
        ? "warning"
        : "error";

  return (
    <Box
      sx={{
        p: { xs: 2, md: 3 },
        display: "grid",
        gap: 2,
        gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
        width: "100%",
        alignContent: "start",
      }}
    >
      <Paper sx={{ p: 2.5, bgcolor: TOKENS.surface1 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
          ATS Keyword Match
        </Typography>
        {!ats ? (
          <Typography variant="body2" sx={{ color: TOKENS.inkSecondary }}>
            Add a job description in the Job Details tab to see keyword coverage.
          </Typography>
        ) : (
          <>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2, my: 1.5 }}>
              <Typography
                variant="h4"
                sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
                color={`${scoreColor}.main`}
              >
                {ats.score}%
              </Typography>
              <LinearProgress
                variant="determinate"
                value={ats.score}
                color={scoreColor}
                sx={{ flexGrow: 1, height: 6, borderRadius: 3, bgcolor: TOKENS.surface2 }}
                aria-label="ATS keyword match score"
              />
            </Box>
            {ats.missing.length > 0 && (
              <>
                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    color: TOKENS.inkSecondary,
                    mt: 2,
                    mb: 1,
                    fontWeight: 600,
                  }}
                >
                  Missing ({ats.missing.length}) — click to send prompt to AI
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
                  {ats.missing.map((k) => (
                    <Chip
                      key={k}
                      label={k}
                      size="small"
                      variant="outlined"
                      clickable
                      disabled={disabled}
                      onClick={() =>
                        onAskAi(
                          `If I genuinely have experience with "${k}", work it into this job's tailored CV using \`cvray cv mutate\`. Otherwise explain why not.`,
                        )
                      }
                      sx={{
                        borderColor: "transparent",
                        color: "#FBBF24",
                        bgcolor: "rgba(251, 191, 36, 0.12)",
                      }}
                    />
                  ))}
                </Box>
              </>
            )}
            {ats.matched.length > 0 && (
              <>
                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    color: TOKENS.inkSecondary,
                    mt: 2,
                    mb: 1,
                    fontWeight: 600,
                  }}
                >
                  Matched ({ats.matched.length})
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
                  {ats.matched.map((k) => (
                    <Chip
                      key={k}
                      label={k}
                      size="small"
                      variant="outlined"
                      sx={{
                        borderColor: TOKENS.accent,
                        color: TOKENS.accent,
                        bgcolor: TOKENS.surface2,
                      }}
                    />
                  ))}
                </Box>
              </>
            )}
          </>
        )}
      </Paper>

      <SectionLayoutCard cv={cv} disabled={disabled} onChange={onChange} />
    </Box>
  );
}
