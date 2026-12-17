"use client";

import React from "react";
import {
  Chip,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { JOB_STATUSES, STATUS_COLORS } from "@/components/cv/jobUtils";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

interface ApplicationsFilterBarProps {
  counts: Record<string, number>;
  statusFilter: string;
  onStatusFilter: (status: string) => void;
  searchQuery: string;
  onSearchQuery: (query: string) => void;
  sortBy: string;
  onSortBy: (sort: string) => void;
  profiles?: { id: string; name: string }[];
  profileFilter?: string;
  onProfileFilter?: (profileId: string) => void;
}

/* --------- ApplicationsFilterBar Component --------- */

export function ApplicationsFilterBar({
  counts,
  statusFilter,
  onStatusFilter,
  searchQuery,
  onSearchQuery,
  sortBy,
  onSortBy,
  profiles,
  profileFilter,
  onProfileFilter,
}: ApplicationsFilterBarProps) {
  const statusChips: string[] = ["All", ...JOB_STATUSES];
  const countKeys = Object.keys(counts);
  for (let i = 0; i < countKeys.length; i += 1) {
    const key = countKeys[i];
    if (key !== "All" && !(JOB_STATUSES as readonly string[]).includes(key)) {
      statusChips.push(key);
    }
  }

  return (
    <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1, mb: 2 }}>
      <Stack
        direction="row"
        role="group"
        aria-label="Filter by status"
        sx={{ flexWrap: "wrap", gap: 0.75, flexGrow: 1 }}
      >
        {statusChips.map((s) => {
          const selected = statusFilter === s;
          const color = STATUS_COLORS[s] ?? TOKENS.accent;
          return (
            <Chip
              key={s}
              size="small"
              label={`${s} · ${counts[s] ?? 0}`}
              onClick={() => onStatusFilter(s)}
              aria-pressed={selected}
              sx={{
                fontWeight: 600,
                fontSize: "0.75rem",
                bgcolor: selected ? color : TOKENS.surface2,
                color: selected ? TOKENS.canvas : TOKENS.inkSecondary,
                border: `1px solid ${selected ? color : TOKENS.border}`,
                "&:hover": {
                  bgcolor: selected ? color : TOKENS.surface1,
                  borderColor: selected ? color : TOKENS.borderHover,
                },
              }}
            />
          );
        })}
      </Stack>

      {profiles && profiles.length > 1 && onProfileFilter && (
        <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 165 } }}>
          <InputLabel id="profile-filter-label">Base CV</InputLabel>
          <Select
            labelId="profile-filter-label"
            value={profileFilter ?? "all"}
            label="Base CV"
            onChange={(e) => onProfileFilter(e.target.value)}
          >
            <MenuItem value="all">All Base CVs</MenuItem>
            {profiles.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                {p.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      <TextField
        size="small"
        placeholder="Search role, company..."
        value={searchQuery}
        onChange={(e) => onSearchQuery(e.target.value)}
        slotProps={{
          htmlInput: { "aria-label": "Search applications" },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: TOKENS.inkMuted, fontSize: 18 }} />
              </InputAdornment>
            ),
          },
        }}
        sx={{ width: { xs: "100%", sm: 200 } }}
      />

      <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 160 } }}>
        <InputLabel id="sort-by-label">Sort By</InputLabel>
        <Select
          labelId="sort-by-label"
          value={sortBy}
          label="Sort By"
          onChange={(e) => onSortBy(e.target.value)}
        >
          <MenuItem value="newest">Date Added (Newest)</MenuItem>
          <MenuItem value="oldest">Date Added (Oldest)</MenuItem>
          <MenuItem value="updated">Recently Updated</MenuItem>
          <MenuItem value="company">Company (A–Z)</MenuItem>
          <MenuItem value="role">Role (A–Z)</MenuItem>
        </Select>
      </FormControl>
    </Stack>
  );
}
