"use client";

import { Box } from "@mui/material";
import { CVData } from "@/lib/types";
import PdfPreview from "@/components/cv/PdfPreview";

// Loaded via next/dynamic with ssr: false (react-pdf is browser-only).
export default function PreviewStep({ data, fill = false }: { data: CVData; fill?: boolean }) {
  return (
    <Box
      sx={{
        height: fill ? "100%" : { xs: 480, md: 720 },
        overflow: "hidden",
        ...(fill ? {} : { borderRadius: 1, border: 1, borderColor: "divider" }),
      }}
    >
      <PdfPreview kind="cv" data={data} />
    </Box>
  );
}
