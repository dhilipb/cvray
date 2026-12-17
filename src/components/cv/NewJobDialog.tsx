"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Alert,
  CircularProgress,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { TOKENS } from "@/theme";
import type { Job } from "./jobUtils";
import { JobFormFields, type JobFormValues, type ProfileOption } from "./JobFormFields";

/* --------- Types & Defaults --------- */

interface NewJobDialogProps {
  open: boolean;
  profileId: string;
  profiles?: ProfileOption[];
  job?: Job | null;
  onClose: (success?: boolean, job?: Job, usedProfileId?: string) => void;
}

const EMPTY_FORM: JobFormValues = {
  company: "",
  role: "",
  jobDescription: "",
  url: "",
  status: "Saved",
  notes: "",
};

/* --------- NewJobDialog Component --------- */

export function NewJobDialog({ open, profileId, profiles, job, onClose }: NewJobDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const isEdit = Boolean(job);

  const [selectedProfileId, setSelectedProfileId] = useState(profileId);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [form, setForm] = useState<JobFormValues>(EMPTY_FORM);
  const [extracting, setExtracting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDialogError(null);
    setSelectedProfileId(job?.userProfileId ?? profileId);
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
        : EMPTY_FORM,
    );
  }, [open, job, profileId]);

  const extractFromJd = async (jobDescription: string) => {
    if (isEdit || form.company || form.role || !jobDescription.trim() || !selectedProfileId) return;
    setExtracting(true);
    try {
      const res = await fetch(`/api/profiles/${selectedProfileId}/jobs/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setForm((prev) => ({
          ...prev,
          jobDescription,
          company: prev.company || data.company,
          role: prev.role || data.role,
        }));
      }
    } catch {
      // Best-effort extraction
    } finally {
      setExtracting(false);
    }
  };

  const urlInvalid = Boolean(form.url && !/^https?:\/\//i.test(form.url.trim()));
  const canSubmit =
    !saving &&
    Boolean(selectedProfileId) &&
    (!isEdit || (Boolean(form.company.trim()) && Boolean(form.role.trim()))) &&
    !urlInvalid;

  const handleSubmit = async (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    if (!canSubmit) return;
    try {
      setSaving(true);
      setDialogError(null);
      const endpoint = isEdit
        ? `/api/profiles/${selectedProfileId}/jobs/${job?.id}`
        : `/api/profiles/${selectedProfileId}/jobs`;
      const res = await fetch(endpoint, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, url: form.url.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onClose(true, data.job, selectedProfileId);
      } else {
        setDialogError(data.error || `Failed to ${isEdit ? "update" : "create"} application`);
      }
    } catch {
      setDialogError("An error occurred while saving");
    } finally {
      setSaving(false);
    }
  };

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
      <DialogTitle id="job-dialog-title" sx={{ fontWeight: 700 }}>
        {isEdit ? "Edit Application" : "New Job Application"}
      </DialogTitle>

      <DialogContent dividers>
        {dialogError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {dialogError}
          </Alert>
        )}
        <JobFormFields
          form={form}
          isEdit={isEdit}
          extracting={extracting}
          urlInvalid={urlInvalid}
          selectedProfileId={selectedProfileId}
          profiles={profiles}
          onProfileChange={setSelectedProfileId}
          onChange={(k, v) => setForm((prev) => ({ ...prev, [k]: v }))}
          onPasteJd={(text) => void extractFromJd(text)}
        />
      </DialogContent>

      <DialogActions sx={{ px: 2.5, py: 1.75 }}>
        <Button
          onClick={() => onClose(false)}
          disabled={saving}
          sx={{ color: TOKENS.inkSecondary }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          type="submit"
          disabled={!canSubmit}
          startIcon={saving ? <CircularProgress size={14} color="inherit" /> : undefined}
        >
          {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Application"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
