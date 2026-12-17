"use client";

import React, { useMemo } from "react";
import { Card, CardActionArea, Box, Typography, Chip, Divider, Tooltip } from "@mui/material";
import { TOKENS } from "@/theme";
import { relativeTime } from "./jobUtils";
import { ProfileCardActions } from "./ProfileCardActions";
import {
  extractTopSkills,
  getProfileInitials,
  parseProfileCv,
  type ProfileWithCount,
} from "./profileCardUtils";

export type { ProfileWithCount };

/* --------- Types --------- */

interface ProfileCardProps {
  profile: ProfileWithCount;
  onClick: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (profile: ProfileWithCount) => void;
  onNewJob?: (profile: ProfileWithCount) => void;
}

/* --------- ProfileCard Component --------- */

export function ProfileCard({ profile, onClick, onEdit, onDelete, onNewJob }: ProfileCardProps) {
  const jobCount = profile._count?.JobApplications ?? 0;
  const cvData = useMemo(
    () => parseProfileCv(profile.parsedProfileJson),
    [profile.parsedProfileJson],
  );
  const topSkills = useMemo(() => extractTopSkills(cvData), [cvData]);
  const role = cvData.title || "Base CV";
  const initials = getProfileInitials(profile.name);

  return (
    <Card
      sx={{
        bgcolor: TOKENS.surface1,
        border: `1px solid ${TOKENS.border}`,
        borderRadius: 2,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        transition: "border-color 0.15s",
        "&:hover": { borderColor: TOKENS.borderHover },
      }}
    >
      <CardActionArea
        onClick={() => onClick(profile.id)}
        aria-label={`Open applications for ${profile.name}`}
        sx={{
          flexGrow: 1,
          p: 1.5,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          "&:hover, & .MuiCardActionArea-focusHighlight": { bgcolor: "transparent" },
          "&.Mui-focusVisible": { outline: `2px solid ${TOKENS.accent}`, outlineOffset: -2 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, width: "100%", mb: 1 }}>
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: 1,
              bgcolor: TOKENS.accentSoft,
              color: TOKENS.accent,
              display: "grid",
              placeItems: "center",
              fontWeight: 700,
              fontSize: "0.72rem",
              flexShrink: 0,
            }}
          >
            {initials}
          </Box>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              variant="subtitle1"
              noWrap
              sx={{ fontWeight: 600, color: TOKENS.inkPrimary, lineHeight: 1.3 }}
            >
              {profile.name}
            </Typography>
            <Typography variant="caption" noWrap sx={{ color: TOKENS.accent, display: "block" }}>
              {role}
            </Typography>
          </Box>
          <Tooltip title={`Updated ${new Date(profile.updatedAt).toLocaleString()}`}>
            <Typography variant="caption" sx={{ color: TOKENS.inkMuted, flexShrink: 0 }}>
              {relativeTime(profile.updatedAt)}
            </Typography>
          </Tooltip>
        </Box>

        {profile.description && (
          <Typography
            variant="body2"
            sx={{
              color: TOKENS.inkSecondary,
              mb: 1,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              lineHeight: 1.55,
            }}
          >
            {profile.description}
          </Typography>
        )}

        {topSkills.length > 0 && (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: "auto", width: "100%" }}>
            {topSkills.map((skill, idx) => (
              <Chip
                key={`${skill}-${idx}`}
                label={skill}
                size="small"
                sx={{
                  bgcolor: TOKENS.surface2,
                  color: TOKENS.inkSecondary,
                  fontSize: "0.66rem",
                  height: 18,
                }}
              />
            ))}
          </Box>
        )}
      </CardActionArea>

      <Divider />

      <ProfileCardActions
        profile={profile}
        jobCount={jobCount}
        onClick={onClick}
        onEdit={onEdit}
        onDelete={onDelete}
        onNewJob={onNewJob}
      />
    </Card>
  );
}
