"use client";

import React from "react";
import { Box, Grid, MenuItem, TextField } from "@mui/material";
import { JOB_STATUSES } from "./jobUtils";

/* --------- Types --------- */

export interface JobFormValues {
  company: string;
  role: string;
  jobDescription: string;
  url: string;
  status: string;
  notes: string;
}

export interface ProfileOption {
  id: string;
  name: string;
}

interface JobFormFieldsProps {
  form: JobFormValues;
  isEdit: boolean;
  extracting: boolean;
  urlInvalid: boolean;
  selectedProfileId: string;
  profiles?: ProfileOption[];
  onProfileChange: (id: string) => void;
  onChange: (key: keyof JobFormValues, value: string) => void;
  onPasteJd: (text: string) => void;
}

/* --------- JobFormFields Component --------- */

export function JobFormFields({
  form,
  isEdit,
  extracting,
  urlInvalid,
  selectedProfileId,
  profiles,
  onProfileChange,
  onChange,
  onPasteJd,
}: JobFormFieldsProps) {
  const statusOptions = (JOB_STATUSES as readonly string[]).includes(form.status)
    ? JOB_STATUSES
    : [...JOB_STATUSES, form.status];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 0.5 }}>
      {!isEdit && profiles && profiles.length > 1 && (
        <TextField
          select
          fullWidth
          size="small"
          label="Base CV Profile"
          value={selectedProfileId}
          onChange={(e) => onProfileChange(e.target.value)}
        >
          {profiles.map((p) => (
            <MenuItem key={p.id} value={p.id}>
              {p.name}
            </MenuItem>
          ))}
        </TextField>
      )}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            fullWidth
            size="small"
            required={isEdit}
            label="Company Name"
            value={form.company}
            onChange={(e) => onChange("company", e.target.value)}
            slotProps={{ htmlInput: { maxLength: 200 } }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            fullWidth
            size="small"
            required={isEdit}
            label="Job Title"
            value={form.role}
            onChange={(e) => onChange("role", e.target.value)}
            slotProps={{ htmlInput: { maxLength: 200 } }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 8 }}>
          <TextField
            fullWidth
            size="small"
            type="url"
            label="Job Posting URL"
            placeholder="https://..."
            value={form.url}
            onChange={(e) => onChange("url", e.target.value)}
            error={urlInvalid}
            helperText={urlInvalid ? "Must start with http:// or https://" : undefined}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Status"
            value={form.status}
            onChange={(e) => onChange("status", e.target.value)}
          >
            {statusOptions.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
      </Grid>

      <TextField
        fullWidth
        autoFocus={!isEdit}
        label="Job Description"
        multiline
        minRows={isEdit ? 4 : 6}
        maxRows={12}
        placeholder="Paste the job description to tailor a role-specific copy of your Base CV..."
        value={form.jobDescription}
        onChange={(e) => onChange("jobDescription", e.target.value)}
        onPaste={(e) => onPasteJd(e.clipboardData.getData("text"))}
        helperText={
          extracting
            ? "Reading company and job title..."
            : "Your Base CV stays untouched — this application gets its own tailored copy."
        }
      />

      <TextField
        fullWidth
        size="small"
        label="Notes"
        multiline
        minRows={2}
        maxRows={6}
        placeholder="Recruiter contact, interview dates, salary range..."
        value={form.notes}
        onChange={(e) => onChange("notes", e.target.value)}
      />
    </Box>
  );
}
