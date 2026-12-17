"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  TextField,
  Button,
  Alert,
  Grid,
  MenuItem,
  CircularProgress,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { JOB_STATUSES, Job } from "./jobUtils";

/* --------- Interface & Props --------- */
interface NewJobDialogProps {
  open: boolean;
  profileId: string;
  /** When set, the dialog edits this job instead of creating a new one. */
  job?: Job | null;
  onClose: (success?: boolean, job?: Job) => void;
}

const emptyForm = {
  company: "",
  role: "",
  jobDescription: "",
  url: "",
  status: "Saved",
  notes: "",
};

/* --------- NewJobDialog Component --------- */
export function NewJobDialog({ open, profileId, job, onClose }: NewJobDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const isEdit = !!job;
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [extracting, setExtracting] = useState(false);

  // Reset the form each time the dialog opens (prefilled in edit mode)
  useEffect(() => {
    if (!open) return;
    setDialogError(null);
    setForm(
      job
        ? {
            company: job.company,
            role: job.role,
            jobDescription: job.jobDescription ?? "",
            url: job.url ?? "",
            status: job.status,
            notes: job.notes ?? "",
          }
        : emptyForm,
    );
  }, [open, job]);

  const set = (key: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  // Pasting a JD into an untouched create form fills company + title via AI.
  const extractFromJd = async (jobDescription: string) => {
    if (isEdit || form.company || form.role || !jobDescription.trim()) return;
    setExtracting(true);
    try {
      const res = await fetch(`/api/profiles/${profileId}/jobs/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setForm((f) => ({
          ...f,
          jobDescription,
          company: f.company || data.company,
          role: f.role || data.role,
        }));
      }
    } catch (err) {
      console.error(err); // best effort: user can still type the fields
    } finally {
      setExtracting(false);
    }
  };

  const urlInvalid = !!form.url && !/^https?:\/\//i.test(form.url.trim());
  const canSubmit =
    !saving && (!isEdit || (!!form.company.trim() && !!form.role.trim())) && !urlInvalid;
  // Keep a legacy status (not in the pipeline) selectable so the field is not blank
  const statusOptions = (JOB_STATUSES as readonly string[]).includes(form.status)
    ? JOB_STATUSES
    : [...JOB_STATUSES, form.status];

  const handleSubmit = async (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    if (!canSubmit) return;
    try {
      setSaving(true);
      setDialogError(null);
      const res = await fetch(
        isEdit ? `/api/profiles/${profileId}/jobs/${job.id}` : `/api/profiles/${profileId}/jobs`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, url: form.url.trim() }),
        },
      );
      const data = await res.json();
      if (res.ok && data.success) {
        onClose(true, data.job);
      } else {
        setDialogError(data.error || `Failed to ${isEdit ? "update" : "create"} job`);
      }
    } catch (err) {
      console.error(err);
      setDialogError("An error occurred");
    } finally {
      setSaving(false);
    }
  };

  const willUseAi = !isEdit && !!form.jobDescription.trim();

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : () => onClose(false)}
      maxWidth="md"
      fullWidth
      fullScreen={fullScreen}
      aria-labelledby="job-dialog-title"
      slotProps={{ paper: { component: "form", onSubmit: handleSubmit } }}
    >
      <DialogTitle
        id="job-dialog-title"
        sx={{ fontWeight: 700, fontFamily: '"Outfit", sans-serif' }}
      >
        {isEdit ? "Edit Application" : "New Application"}
      </DialogTitle>

      <DialogContent dividers sx={{ borderColor: "rgba(255,255,255,0.05)" }}>
        {dialogError && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {dialogError}
          </Alert>
        )}
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3, pt: 1 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required={isEdit}
                label="Company Name"
                helperText={isEdit ? undefined : "Optional, filled from the description"}
                value={form.company}
                onChange={set("company")}
                slotProps={{ htmlInput: { maxLength: 200 } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required={isEdit}
                label="Job Title"
                helperText={isEdit ? undefined : "Optional, filled from the description"}
                value={form.role}
                onChange={set("role")}
                slotProps={{ htmlInput: { maxLength: 200 } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField
                fullWidth
                type="url"
                label="Job Posting URL"
                placeholder="https://..."
                value={form.url}
                onChange={set("url")}
                error={urlInvalid}
                helperText={urlInvalid ? "Must start with http:// or https://" : " "}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                label="Status"
                value={form.status}
                onChange={set("status")}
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
            maxRows={14}
            placeholder="Paste the job description here so AI can analyze and tailor your CV..."
            value={form.jobDescription}
            onChange={set("jobDescription")}
            onPaste={(e) => void extractFromJd(e.clipboardData.getData("text"))}
            helperText={
              extracting
                ? "Reading company and job title..."
                : isEdit
                  ? "Editing the description does not regenerate the tailored CV."
                  : "Optional. With a description, AI drafts a tailored cover letter (takes a few seconds)."
            }
          />

          <TextField
            fullWidth
            label="Notes"
            multiline
            minRows={2}
            maxRows={8}
            placeholder="Recruiter contact, interview dates, salary range..."
            value={form.notes}
            onChange={set("notes")}
          />
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={() => onClose(false)} disabled={saving} sx={{ color: "text.secondary" }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          type="submit"
          disabled={!canSubmit}
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}
          sx={{
            fontWeight: 600,
          }}
        >
          {saving
            ? willUseAi
              ? "Tailoring with AI..."
              : "Saving..."
            : isEdit
              ? "Save Changes"
              : willUseAi
                ? "Tailor CV with AI"
                : "Add Application"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
