"use client";

import React, { useState } from "react";
import { Box, IconButton, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import { TOKENS } from "@/theme";

/* --------- File Helpers --------- */

const MAX_CV_FILE_BYTES = 5 * 1024 * 1024;

export function nameFromCvFile(fileName: string): string {
  return fileName
    .replace(/\.(pdf|txt)$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function validateCvFile(file: File): string | null {
  if (file.size > MAX_CV_FILE_BYTES) return "File too large (max 5 MB)";
  const lower = file.name.toLowerCase();
  if (!lower.endsWith(".pdf") && !lower.endsWith(".txt")) {
    return "Only PDF or TXT files are supported.";
  }
  return null;
}

/* --------- Types --------- */

interface FileDropPickerProps {
  selectedFile: File | null;
  onSelect: (file: File | undefined) => void;
  onClear: () => void;
}

/* --------- FileDropPicker Component --------- */

export function FileDropPicker({ selectedFile, onSelect, onClear }: FileDropPickerProps) {
  const [dragging, setDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    onSelect(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragging(false);
    onSelect(e.dataTransfer.files?.[0]);
  };

  if (selectedFile) {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          p: 1.5,
          border: `1px solid ${TOKENS.accent}`,
          borderRadius: 1.5,
          bgcolor: TOKENS.surface2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
          <DescriptionOutlinedIcon sx={{ color: TOKENS.accent, flexShrink: 0 }} />
          <Typography variant="body2" noWrap title={selectedFile.name} sx={{ fontWeight: 600 }}>
            {selectedFile.name}
          </Typography>
        </Box>
        <IconButton
          size="small"
          aria-label="Remove selected file"
          onClick={onClear}
          sx={{ color: TOKENS.inkSecondary, "&:hover": { color: "error.main" } }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
    );
  }

  return (
    <Box
      component="label"
      onDragOver={(e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e: React.DragEvent<HTMLLabelElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={handleDrop}
      sx={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 1,
        py: 3.5,
        px: 2,
        borderRadius: 1.5,
        border: `1px dashed ${dragging ? TOKENS.accent : TOKENS.borderHover}`,
        bgcolor: TOKENS.surface2,
        cursor: "pointer",
        textAlign: "center",
        transition: "border-color 0.15s",
        "&:hover": { borderColor: TOKENS.accent },
        "&:focus-within": {
          borderColor: TOKENS.accent,
          outline: `2px solid ${TOKENS.accent}`,
          outlineOffset: 2,
        },
      }}
    >
      <CloudUploadIcon sx={{ fontSize: 28, color: TOKENS.accent }} />
      <Typography variant="body2" sx={{ fontWeight: 600, color: TOKENS.inkPrimary }}>
        Drop your Base CV here, or click to browse
      </Typography>
      <Typography variant="caption" sx={{ color: TOKENS.inkMuted }}>
        PDF or TXT · max 5 MB · Leave empty to start from a blank template
      </Typography>
      <input
        type="file"
        accept=".pdf,.txt"
        onChange={handleFileChange}
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: "hidden",
          clip: "rect(0, 0, 0, 0)",
          whiteSpace: "nowrap",
          border: 0,
        }}
      />
    </Box>
  );
}
