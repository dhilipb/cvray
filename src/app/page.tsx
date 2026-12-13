import React from "react";
import { Box, Container, Typography, Stack, Grid, Paper } from "@mui/material";
import BoltIcon from "@mui/icons-material/Bolt";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ViewKanbanIcon from "@mui/icons-material/ViewKanban";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import { SignInButton } from "@/components/auth/SignInButton";
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";

const FEATURES = [
  {
    icon: AutoAwesomeIcon,
    title: "AI-tailored CVs",
    text: "Upload your CV once, then tailor it and a cover letter to each job description.",
  },
  {
    icon: ViewKanbanIcon,
    title: "Application tracker",
    text: "Follow every role from Saved to Offer with status, notes and links in one place.",
  },
  {
    icon: PictureAsPdfIcon,
    title: "Polished PDFs",
    text: "Pick a template and theme, then export a print-ready PDF in seconds.",
  },
];

/* --------- Page --------- */

export default async function Home() {
  const session = await getAuthSession();

  if (session) {
    redirect("/profiles");
  }
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background:
          "radial-gradient(60% 50% at 15% 0%, rgba(16,185,129,0.14) 0%, transparent 70%), radial-gradient(50% 40% at 100% 100%, rgba(217,70,239,0.08) 0%, transparent 70%), #09090b",
      }}
    >
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <BoltIcon sx={{ color: "primary.main" }} aria-hidden />
          <Typography sx={{ fontWeight: 800, fontSize: "1.25rem", letterSpacing: "-0.02em" }}>
            CVRay
          </Typography>
        </Stack>
      </Container>

      <Container
        maxWidth="lg"
        component="main"
        sx={{ flex: 1, display: "flex", alignItems: "center", py: { xs: 4, md: 8 } }}
      >
        <Grid container spacing={{ xs: 5, md: 8 }} sx={{ alignItems: "center", width: "100%" }}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Stack spacing={3}>
              <Typography
                variant="h2"
                component="h1"
                sx={{
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  lineHeight: 1.05,
                  fontSize: { xs: "2.5rem", sm: "3.5rem", md: "4.25rem" },
                }}
              >
                Land the interview with a CV{" "}
                <Box
                  component="span"
                  sx={{
                    background: "linear-gradient(90deg, #34d399, #10b981)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  tailored to every job.
                </Box>
              </Typography>
              <Typography
                color="text.secondary"
                sx={{ maxWidth: 520, fontSize: { xs: "1.05rem", sm: "1.25rem" } }}
              >
                Upload your CV once. CVRay rewrites it and your cover letter for each role, tracks
                your applications, and exports a clean PDF.
              </Typography>
              <Stack spacing={2} sx={{ pt: 2 }}>
                {FEATURES.map(({ icon: Icon, title, text }) => (
                  <Stack key={title} direction="row" spacing={2} sx={{ alignItems: "flex-start" }}>
                    <Box
                      sx={{
                        p: 1,
                        borderRadius: 2,
                        display: "flex",
                        bgcolor: "rgba(16,185,129,0.12)",
                        border: "1px solid rgba(16,185,129,0.25)",
                      }}
                    >
                      <Icon sx={{ color: "primary.main" }} aria-hidden />
                    </Box>
                    <Box>
                      <Typography component="h2" sx={{ fontWeight: 700 }}>
                        {title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {text}
                      </Typography>
                    </Box>
                  </Stack>
                ))}
              </Stack>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Paper sx={{ p: { xs: 3, sm: 4 }, maxWidth: 440, mx: { xs: "auto", md: 0 } }}>
              <Typography variant="h5" component="h2" sx={{ fontWeight: 700, mb: 3 }}>
                Welcome
              </Typography>
              <SignInButton />
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
