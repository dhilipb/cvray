"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  TextField,
  Button,
  IconButton,
  Alert,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useRouter } from "next/navigation";
import { TOKENS } from "@/theme";
import { useTerminal } from "@/components/terminal/TerminalContext";
import { FileDropPicker, nameFromCvFile, validateCvFile } from "./FileDropPicker";

/* --------- Types --------- */

interface CreateProfileDialogProps {
  open: boolean;
  initialFile?: File | null;
  onClose: () => void;
}

/* --------- CreateProfileDialog Component --------- */

export function CreateProfileDialog({ open, initialFile, onClose }: CreateProfileDialogProps) {
  const router = useRouter();
  const { sendCommand } = useTerminal();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const applyFile = (file: File | undefined) => {
    if (!file) return;
    const err = validateCvFile(file);
    if (err) {
      setDialogError(err);
      return;
    }
    setDialogError(null);
    setSelectedFile(file);
    setNewName((prev) => prev.trim() || nameFromCvFile(file.name));
  };

  useEffect(() => {
    if (!open) return;
    setDialogError(null);
    if (!initialFile) {
      setSelectedFile(null);
      setNewName("");
      setNewDescription("");
      return;
    }
    const err = validateCvFile(initialFile);
    if (err) {
      setDialogError(err);
      setSelectedFile(null);
    } else {
      setSelectedFile(initialFile);
      setNewName(nameFromCvFile(initialFile.name));
      setNewDescription("");
    }
  }, [open, initialFile]);

  const handleUpload = async () => {
    try {
      setUploading(true);
      setDialogError(null);
      const formData = new FormData();
      if (selectedFile) formData.append("file", selectedFile);
      formData.append(
        "name",
        newName.trim() || (selectedFile ? nameFromCvFile(selectedFile.name) : ""),
      );
      formData.append("description", newDescription.trim());

      const res = await fetch("/api/upload-cv", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        if (data.needsCliParse && data.uploadedFilePath && data.profile?.id) {
          const prompt = `Read the uploaded CV at "${data.uploadedFilePath}", extract all sections into valid CVData JSON, and save it to Base CV profile ${data.profile.id} using \`cvray cv set --profile ${data.profile.id} --stdin\`.`;
          sendCommand(prompt);
        }
        setNewName("");
        setNewDescription("");
        setSelectedFile(null);
        onClose();
        router.push(`/profiles/${data.profile.id}/edit`);
      } else {
        setDialogError(data.error || "Upload failed");
      }
    } catch {
      setDialogError("An error occurred during upload");
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    if (uploading) return;
    setNewName("");
    setNewDescription("");
    setSelectedFile(null);
    setDialogError(null);
    onClose();
  };

  const submitLabel = uploading
    ? selectedFile
      ? "Importing Base CV..."
      : "Creating..."
    : selectedFile
      ? "Upload Base CV"
      : "Create Blank Base CV";

  return (
    <Dialog
      open={open}
      onClose={handleCancel}
      maxWidth="sm"
      fullWidth
      fullScreen={fullScreen}
      aria-labelledby="create-profile-title"
    >
      <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Typography
          id="create-profile-title"
          component="span"
          variant="h6"
          sx={{ fontWeight: 700 }}
        >
          Upload Base CV
        </Typography>
        <IconButton onClick={handleCancel} size="small" aria-label="Close" disabled={uploading}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {dialogError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {dialogError}
          </Alert>
        )}
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.25, pt: 0.5 }}>
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              1. Base CV File (PDF or TXT)
            </Typography>
            <FileDropPicker
              selectedFile={selectedFile}
              onSelect={applyFile}
              onClear={() => setSelectedFile(null)}
            />
          </Box>
          <TextField
            label="Base CV Name (optional)"
            placeholder="Auto-filled from file or parsed CV name"
            fullWidth
            size="small"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
          <TextField
            label="Focus / Notes (optional)"
            placeholder="e.g. Senior QA Lead · Automation & FinTech focus"
            fullWidth
            size="small"
            multiline
            rows={2}
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 2.5, py: 1.75 }}>
        <Button onClick={handleCancel} disabled={uploading} sx={{ color: TOKENS.inkSecondary }}>
          Cancel
        </Button>
        <Button variant="contained" disabled={uploading} onClick={handleUpload}>
          {submitLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
