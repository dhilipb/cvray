"use client";

import React, { useRef, useState } from "react";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

interface BaseCvDropzoneProps {
  seeding: boolean;
  onFilePicked: (file: File) => void;
  onOpenDialog: () => void;
  onLoadSample: () => void;
}

/* --------- BaseCvDropzone Component --------- */

export function BaseCvDropzone({
  seeding,
  onFilePicked,
  onOpenDialog,
  onLoadSample,
}: BaseCvDropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFilePicked(file);
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) onFilePicked(file);
  };

  return (
    <Paper
      onDragOver={(e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e: React.DragEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={handleDrop}
      sx={{
        p: { xs: 3, sm: 4 },
        textAlign: "center",
        bgcolor: TOKENS.surface1,
        border: `1px dashed ${dragging ? TOKENS.accent : TOKENS.borderHover}`,
        borderRadius: 2,
      }}
    >
      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: 1.5,
          bgcolor: TOKENS.surface2,
          border: `1px solid ${TOKENS.border}`,
          color: TOKENS.accent,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          mb: 1.5,
        }}
      >
        <CloudUploadIcon />
      </Box>
      <Typography variant="h6" sx={{ fontWeight: 700, color: TOKENS.inkPrimary, mb: 0.5 }}>
        Upload your Base CV to get started
      </Typography>
      <Typography
        variant="body2"
        sx={{ color: TOKENS.inkSecondary, maxWidth: 480, mx: "auto", mb: 2.5 }}
      >
        Drop a PDF or TXT resume here. Your Base CV stays clean while you spin up a tailored copy
        for every job position you apply to.
      </Typography>

      <Stack
        direction="row"
        spacing={1.25}
        sx={{ justifyContent: "center", flexWrap: "wrap", gap: 1 }}
      >
        <Button
          variant="contained"
          startIcon={<CloudUploadIcon />}
          onClick={() => fileInputRef.current?.click()}
        >
          Upload Base CV (PDF / TXT)
        </Button>
        <input ref={fileInputRef} type="file" hidden accept=".pdf,.txt" onChange={handleInput} />
        <Button variant="outlined" onClick={onOpenDialog}>
          Create Blank Base CV
        </Button>
        <Button
          variant="outlined"
          startIcon={<AutoFixHighIcon />}
          disabled={seeding}
          onClick={onLoadSample}
        >
          {seeding ? "Loading sample..." : "Load Sample"}
        </Button>
      </Stack>
    </Paper>
  );
}
