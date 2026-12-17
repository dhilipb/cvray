"use client";

import React, { useEffect, useRef, useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { TOKENS } from "@/theme";

/* --------- Types --------- */

interface Props {
  value: string;
  onChange: (value: string) => void;
  onGenerate: () => void;
  disabled?: boolean;
}

/* --------- CoverLetterEditor Component --------- */

export function CoverLetterEditor({ value, onChange, onGenerate, disabled }: Props) {
  const [draft, setDraft] = useState(value);
  const committed = useRef(value);

  useEffect(() => {
    if (value !== committed.current) {
      committed.current = value;
      setDraft(value);
    }
  }, [value]);

  useEffect(() => {
    if (draft === committed.current) return;
    const t = setTimeout(() => {
      committed.current = draft;
      onChange(draft);
    }, 700);
    return () => clearTimeout(t);
  }, [draft, onChange]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, p: 2, height: "100%" }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          Cover Letter
        </Typography>
        <Button
          size="small"
          variant="outlined"
          startIcon={<AutoAwesomeOutlinedIcon sx={{ fontSize: "14px !important" }} />}
          onClick={onGenerate}
          disabled={disabled}
          sx={{ color: TOKENS.accent }}
        >
          {value ? "Rewrite with AI" : "Draft with AI"}
        </Button>
      </Box>
      <TextField
        multiline
        fullWidth
        minRows={12}
        value={draft}
        disabled={disabled}
        placeholder="Write your cover letter here, or draft one in the CLI dock."
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== committed.current) {
            committed.current = draft;
            onChange(draft);
          }
        }}
        slotProps={{ htmlInput: { maxLength: 20000, "aria-label": "Cover letter text" } }}
        sx={{
          flexGrow: 1,
          "& .MuiInputBase-root": { alignItems: "flex-start", fontSize: "0.85rem" },
        }}
      />
      <Typography variant="caption" sx={{ color: TOKENS.inkSecondary }}>
        {draft.trim()
          ? `${draft.trim().split(/\s+/).length} words`
          : "Empty — a placeholder letter is shown in the PDF."}
      </Typography>
    </Box>
  );
}
