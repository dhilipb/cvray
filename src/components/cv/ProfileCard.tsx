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
          p: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          "&:hover, & .MuiCardActionArea-focusHighlight": { bgcolor: "transparent" },
          "&.Mui-focusVisible": { outline: `2px solid ${TOKENS.accent}`, outlineOffset: -2 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, width: "100%", mb: 1.25 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 1.5,
              bgcolor: TOKENS.surface2,
              border: `1px solid ${TOKENS.border}`,
              color: TOKENS.accent,
              display: "grid",
              placeItems: "center",
              fontWeight: 700,
              fontSize: "0.875rem",
              fontFamily: '"Outfit", sans-serif',
              flexShrink: 0,
            }}
          >
            {initials}
          </Box>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              variant="subtitle1"
              noWrap
              sx={{ fontWeight: 700, color: TOKENS.inkPrimary, lineHeight: 1.25 }}
            >
              {profile.name}
            </Typography>
            <Typography variant="caption" noWrap sx={{ color: TOKENS.accent, fontWeight: 600 }}>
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
              mb: 1.25,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              fontSize: "0.8125rem",
              lineHeight: 1.45,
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
                  border: `1px solid ${TOKENS.border}`,
                  fontSize: "0.7rem",
                  height: 22,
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
