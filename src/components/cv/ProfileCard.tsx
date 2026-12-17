"use client";

import React from "react";
import {
  Card,
  CardActionArea,
  CardActions,
  Box,
  Typography,
  Chip,
  Button,
  Divider,
  IconButton,
  Tooltip,
} from "@mui/material";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import WorkOutlineIcon from "@mui/icons-material/WorkOutlined";
import { Profile, CVData } from "@/lib/types";
import { relativeTime } from "./jobUtils";

/* --------- Interface & Props --------- */
export type ProfileWithCount = Profile & { _count?: { JobApplications: number } };

interface ProfileCardProps {
  profile: ProfileWithCount;
  onClick: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (profile: ProfileWithCount) => void;
}

/* --------- ProfileCard Component --------- */
export function ProfileCard({ profile, onClick, onEdit, onDelete }: ProfileCardProps) {
  const jobCount = profile._count?.JobApplications ?? 0;
  let cvData: CVData = {
    name: "",
    title: "",
    email: "",
    phone: "",
    summary: "",
    skills: [],
    experience: [],
    education: [],
    certifications: [],
  };

  try {
    if (profile.parsedProfileJson) {
      cvData = JSON.parse(profile.parsedProfileJson);
    }
  } catch (error) {
    console.error("Failed to parse profile JSON", error);
  }

  const role = cvData.title || "Professional Profile";
  const parts = profile.name.trim().split(/\s+/);
  const initials =
    parts.length === 0 || !parts[0]
      ? "P"
      : parts.length === 1
        ? parts[0].slice(0, 2).toUpperCase()
        : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();

  /* --------- Extract Skills --------- */
  const topSkills: string[] = [];
  if (cvData.skills) {
    for (const cat of cvData.skills) {
      if (cat.items) {
        const items = cat.items.split(/, |,/g).filter(Boolean);
        for (const item of items) {
          if (topSkills.length < 4) {
            topSkills.push(item.trim());
          }
        }
      }
    }
  }

  return (
    <Card
      sx={{
        bgcolor: "background.paper",
        border: "1px solid rgba(255, 255, 255, 0.08)",
        borderRadius: 2,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
        transition: "border-color 0.15s",
        "&:hover": {
          borderColor: "primary.main",
          "& .arrow-icon": { color: "#10b981" },
        },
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
          justifyContent: "flex-start",
          "&:hover": {
            bgcolor: "transparent",
          },
          "& .MuiCardActionArea-focusHighlight": {
            bgcolor: "transparent",
          },
          // The focus highlight is hidden above, so keyboard users need an outline
          "&.Mui-focusVisible": {
            outline: "2px solid",
            outlineColor: "primary.main",
            outlineOffset: -2,
          },
        }}
      >
        {/* Header */}
        <Box sx={{ display: "flex", alignItems: "flex-start", width: "100%", mb: 1.5 }}>
          <Box
            className="avatar-container"
            sx={{
              width: 52,
              height: 52,
              borderRadius: "50%",
              bgcolor: "rgba(16, 185, 129, 0.12)",
              border: "2px solid rgba(16, 185, 129, 0.3)",
              color: "#10b981",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: "1.2rem",
              fontFamily: '"Outfit", sans-serif',
              mr: 2,
              flexShrink: 0,
              transition: "transform 0.15s",
            }}
          >
            {initials}
          </Box>

          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1,
              }}
            >
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  fontFamily: '"Outfit", sans-serif',
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  color: "#ffffff",
                  fontSize: "1.15rem",
                }}
              >
                {profile.name}
              </Typography>
              <ArrowForwardIcon
                className="arrow-icon"
                sx={{
                  fontSize: 18,
                  color: "rgba(255, 255, 255, 0.3)",
                  transition: "transform 0.15s",
                  flexShrink: 0,
                  mr: 0.5,
                }}
              />
            </Box>
            <Chip
              label={role}
              size="small"
              sx={{
                mt: 0.75,
                bgcolor: "rgba(16, 185, 129, 0.06)",
                color: "#10b981",
                border: "1px solid rgba(16, 185, 129, 0.15)",
                fontWeight: 600,
                fontSize: "0.75rem",
                borderRadius: 1.5,
              }}
            />
          </Box>
        </Box>

        {profile.description && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              mb: 3,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              minHeight: 40,
              fontSize: "0.875rem",
              lineHeight: 1.5,
            }}
          >
            {profile.description}
          </Typography>
        )}

        {/* Skills Preview */}
        {topSkills.length > 0 && (
          <Box sx={{ width: "100%", mt: "auto" }}>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}>
              {topSkills.map((skill, index) => (
                <Chip
                  key={index}
                  label={skill}
                  size="small"
                  sx={{
                    bgcolor: "rgba(255, 255, 255, 0.03)",
                    color: "rgba(255, 255, 255, 0.5)",
                    fontSize: "0.7rem",
                    height: 22,
                    border: "1px solid rgba(255, 255, 255, 0.05)",
                    borderRadius: 1.5,
                    px: 0.5,
                  }}
                />
              ))}
            </Box>
          </Box>
        )}
      </CardActionArea>

      <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.05)" }} />

      {/* Footer */}
      <CardActions
        sx={{
          px: 3,
          py: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          bgcolor: "rgba(9, 9, 11, 0.15)",
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            color: "text.secondary",
            gap: 0.75,
            minWidth: 0,
          }}
        >
          <WorkOutlineIcon sx={{ fontSize: 13, color: "rgba(255, 255, 255, 0.3)" }} />
          <Typography
            variant="caption"
            sx={{ fontSize: "0.7rem", color: "rgba(255, 255, 255, 0.55)" }}
          >
            {jobCount} {jobCount === 1 ? "job" : "jobs"}
          </Typography>
          <CalendarTodayIcon sx={{ fontSize: 12, color: "rgba(255, 255, 255, 0.3)", ml: 1 }} />
          <Tooltip title={new Date(profile.updatedAt).toLocaleString()}>
            <Typography
              variant="caption"
              noWrap
              sx={{ fontSize: "0.7rem", color: "rgba(255, 255, 255, 0.45)" }}
            >
              {relativeTime(profile.updatedAt)}
            </Typography>
          </Tooltip>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
          <Tooltip title="Delete profile">
            <IconButton
              size="small"
              aria-label={`Delete profile ${profile.name}`}
              onClick={() => onDelete(profile)}
              sx={{ color: "rgba(255,255,255,0.4)", "&:hover": { color: "error.main" } }}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Button
            size="small"
            variant="outlined"
            startIcon={<EditIcon sx={{ fontSize: 13 }} />}
            onClick={(e) => {
              e.stopPropagation();
              onEdit(profile.id);
            }}
            sx={{
              borderColor: "rgba(16, 185, 129, 0.25)",
              color: "#10b981",
              fontSize: "0.75rem",
              fontWeight: 600,
              px: 1.5,
              py: 0.5,
              borderRadius: 2,
              minWidth: 0,
              textTransform: "none",
              transition: "all 0.3s ease",
              "&:hover": {
                borderColor: "#10b981",
                bgcolor: "rgba(16, 185, 129, 0.05)",
                boxShadow: "0 2px 8px rgba(16, 185, 129, 0.15)",
              },
            }}
          >
            Edit
          </Button>
        </Box>
      </CardActions>
    </Card>
  );
}
