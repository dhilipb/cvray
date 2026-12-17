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
import { useTerminal } from "@/components/terminal/TerminalContext";
import { buildNewJobPrompt } from "./jobAiPrompt";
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
  const { sendCommand } = useTerminal();

  const [selectedProfileId, setSelectedProfileId] = useState(profileId);
  const [saving, setSaving] = useState(false);
  const [hydratingJd, setHydratingJd] = useState(false);
  const [jdLoaded, setJdLoaded] = useState(true);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [form, setForm] = useState<JobFormValues>(EMPTY_FORM);

  useEffect(() => {
    if (!open) return;
    setDialogError(null);
    const targetProfileId = job?.userProfileId ?? profileId;
    setSelectedProfileId(targetProfileId);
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

    // /api/applications omits jobDescription; hydrate full record so editing never wipes it.
    if (!job || job.jobDescription !== undefined) {
      setHydratingJd(false);
      setJdLoaded(true);
      return;
    }

    const controller = new AbortController();
    setHydratingJd(true);
    setJdLoaded(false);
    void fetch(`/api/profiles/${targetProfileId}/jobs/${job.id}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { success?: boolean; job?: { jobDescription?: string | null } } | null) => {
        if (controller.signal.aborted) return;
        if (data?.success && data.job) {
          setForm((prev) => ({ ...prev, jobDescription: data.job?.jobDescription ?? "" }));
          setJdLoaded(true);
        }
      })
      .catch(() => {
        // Keep jdLoaded=false so submit omits jobDescription instead of wiping it
      })
      .finally(() => {
        if (!controller.signal.aborted) setHydratingJd(false);
      });

    return () => controller.abort();
  }, [open, job, profileId]);

  const trimmedUrl = form.url.trim();
  const urlInvalid = Boolean(trimmedUrl && !/^https?:\/\//i.test(trimmedUrl));
  const canSubmit =
    !saving &&
    !hydratingJd &&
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
      const payload: Record<string, unknown> = {
        company: form.company,
        role: form.role,
        url: trimmedUrl,
        status: form.status,
        notes: form.notes,
      };
      if (!isEdit || jdLoaded) {
        payload.jobDescription = form.jobDescription;
      }

      const res = await fetch(endpoint, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        const prompt = isEdit ? null : buildNewJobPrompt(data.job.id, form);
        if (prompt) sendCommand(prompt);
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
          urlInvalid={urlInvalid}
          selectedProfileId={selectedProfileId}
          profiles={profiles}
          onProfileChange={setSelectedProfileId}
          onChange={(k, v) => {
            if (k === "jobDescription") setJdLoaded(true);
            setForm((prev) => ({ ...prev, [k]: v }));
          }}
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
          startIcon={
            saving || hydratingJd ? <CircularProgress size={14} color="inherit" /> : undefined
          }
        >
          {saving
            ? "Saving..."
            : hydratingJd
              ? "Loading..."
              : isEdit
                ? "Save Changes"
                : "Create Application"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
