"use client";

import React, { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Grid, TextField, Typography } from "@mui/material";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

export interface JobWithProfile {
  role: string;
  company: string;
  jobDescription?: string | null;
  tweakedCvJson?: string | null;
  userProfile: {
    id?: string;
    name?: string;
    parsedProfileJson: string | null;
  };
}

interface JobDetailsTabProps {
  job: JobWithProfile;
  profileId: string;
  jobId: string;
  onUpdate: (job: Partial<JobWithProfile>) => void;
}

/* --------- JobDetailsTab Component --------- */

export function JobDetailsTab({ job, profileId, jobId, onUpdate }: JobDetailsTabProps) {
  const [role, setRole] = useState(job.role);
  const [company, setCompany] = useState(job.company);
  const [description, setDescription] = useState(job.jobDescription || "");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  // Only sync external updates when the user doesn't have unsaved edits in the form.
  useEffect(() => {
    if (dirty) return;
    setRole(job.role);
    setCompany(job.company);
    setDescription(job.jobDescription || "");
  }, [job.role, job.company, job.jobDescription, dirty]);

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    setSaveError(null);
    try {
      const res = await fetch(`/api/profiles/${profileId}/jobs/${jobId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, company, jobDescription: description }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setDirty(false);
        setSaveSuccess(true);
        onUpdate({ role, company, jobDescription: description });
        if (successTimerRef.current) clearTimeout(successTimerRef.current);
        successTimerRef.current = setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        setSaveError(data.error || "Failed to save job details");
      }
    } catch {
      setSaveError("Network error — job details not saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, width: "100%", maxWidth: 960, color: TOKENS.inkPrimary }}>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
        Job Details
      </Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            fullWidth
            size="small"
            label="Role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setDirty(true);
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            fullWidth
            size="small"
            label="Company"
            value={company}
            onChange={(e) => {
              setCompany(e.target.value);
              setDirty(true);
            }}
          />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <TextField
            fullWidth
            label="Job Description"
            multiline
            rows={14}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setDirty(true);
            }}
          />
        </Grid>
      </Grid>
      <Box sx={{ display: "flex", gap: 1.5, alignItems: "center", mt: 2 }}>
        <Button variant="contained" size="small" onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save Details"}
        </Button>
        {saveSuccess && (
          <Alert severity="success" sx={{ py: 0 }}>
            Saved
          </Alert>
        )}
        {saveError && (
          <Alert severity="error" sx={{ py: 0 }}>
            {saveError}
          </Alert>
        )}
      </Box>
    </Box>
  );
}
