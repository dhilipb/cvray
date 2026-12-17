"use client";

import React, { useState } from "react";
import {
  Box,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  Tooltip,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import EditIcon from "@mui/icons-material/Edit";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { TOKENS } from "@/theme";
import { JOB_STATUSES, STATUS_COLORS, type Job, isSafeUrl } from "./jobUtils";

/* --------- Types --------- */

interface JobRowActionsProps {
  job: Job;
  color: string;
  onStatusChange: (job: Job, status: string) => void;
  onEdit: (job: Job) => void;
  onDuplicate: (job: Job) => void;
  onDelete: (job: Job) => void;
}

/* --------- JobRowActions Component --------- */

export function JobRowActions({
  job,
  color,
  onStatusChange,
  onEdit,
  onDuplicate,
  onDelete,
}: JobRowActionsProps) {
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const closeMenu = () => setMenuAnchor(null);

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.75,
        px: 1.5,
        pb: { xs: 1.25, sm: 0 },
        flexShrink: 0,
        justifyContent: { xs: "flex-end", sm: "flex-start" },
      }}
    >
      <Select
        size="small"
        value={job.status}
        onChange={(e) => onStatusChange(job, e.target.value)}
        slotProps={{ input: { "aria-label": `Status for ${job.role} at ${job.company}` } }}
        sx={{
          minWidth: 132,
          height: 32,
          color,
          fontWeight: 600,
          fontSize: "0.78rem",
          bgcolor: TOKENS.surface2,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: TOKENS.border },
          "& .MuiSvgIcon-root": { color },
        }}
      >
        {!(JOB_STATUSES as readonly string[]).includes(job.status) && (
          <MenuItem value={job.status}>{job.status}</MenuItem>
        )}
        {JOB_STATUSES.map((s) => (
          <MenuItem key={s} value={s} sx={{ fontSize: "0.82rem" }}>
            <Box
              component="span"
              sx={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                bgcolor: STATUS_COLORS[s],
                mr: 1,
                display: "inline-block",
              }}
            />
            {s}
          </MenuItem>
        ))}
      </Select>

      {isSafeUrl(job.url) && (
        <Tooltip title="Open job posting">
          <IconButton
            size="small"
            component="a"
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open job posting in new tab"
            sx={{ color: TOKENS.inkSecondary }}
          >
            <OpenInNewIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      <IconButton
        size="small"
        aria-label="More actions"
        aria-haspopup="true"
        onClick={(e) => setMenuAnchor(e.currentTarget)}
        sx={{ color: TOKENS.inkSecondary }}
      >
        <MoreVertIcon fontSize="small" />
      </IconButton>
      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={closeMenu}>
        <MenuItem
          onClick={() => {
            closeMenu();
            onEdit(job);
          }}
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit details</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            closeMenu();
            onDuplicate(job);
          }}
        >
          <ListItemIcon>
            <ContentCopyIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Duplicate</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            closeMenu();
            onDelete(job);
          }}
          sx={{ color: "error.main" }}
        >
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" sx={{ color: "error.main" }} />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>
    </Box>
  );
}
