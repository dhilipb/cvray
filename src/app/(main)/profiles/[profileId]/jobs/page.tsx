"use client";

import React, { useState, useEffect, use, useCallback, useMemo, useDeferredValue } from "react";
import {
  Box,
  Typography,
  Button,
  Alert,
  IconButton,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Stack,
  Chip,
  Skeleton,
  Tabs,
  Tab,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SearchIcon from "@mui/icons-material/Search";
import WorkOutlineIcon from "@mui/icons-material/WorkOutlined";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { CVData } from "@/lib/types";
import { JobItemRow } from "@/components/cv/JobItemRow";
import { NewJobDialog } from "@/components/cv/NewJobDialog";
import { ConfirmDialog } from "@/components/cv/ConfirmDialog";
import { Toast, ToastState } from "@/components/cv/Toast";
import { JOB_STATUSES, STATUS_COLORS, Job } from "@/components/cv/jobUtils";

// react-pdf is browser-only
const PreviewStep = dynamic(() => import("@/components/cv/wizard/PreviewStep"), {
  ssr: false,
  loading: () => <Skeleton variant="rounded" height={480} />,
});

const emptyStateSx = {
  textAlign: "center",
  py: 4,
  px: 2,
  bgcolor: "background.paper",
  borderRadius: 2,
  border: "1px dashed rgba(255,255,255,0.1)",
} as const;

const time = (d?: string) => (d ? new Date(d).getTime() : 0);

/* --------- Page Component --------- */
export default function JobsPage({ params }: { params: Promise<{ profileId: string }> }) {
  const router = useRouter();
  const { profileId } = use(params);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [tab, setTab] = useState<"jobs" | "cv">("jobs");
  const [cv, setCv] = useState<CVData | null>(null);
  const [cvError, setCvError] = useState<string | null>(null);

  useEffect(() => {
    if (tab !== "cv" || cv) return;
    // parseCv (zod) loads only when the CV tab is opened, keeping it out of first-load JS
    Promise.all([
      fetch(`/api/profiles/${profileId}`).then((r) => r.json()),
      import("@/lib/cv/mutations"),
    ])
      .then(([d, { parseCv }]) => {
        if (!d.success) throw new Error(d.error);
        // A null/corrupt CV would otherwise leave the skeleton spinning forever
        const parsed = parseCv(d.profile.parsedProfileJson);
        if (!parsed) throw new Error("Invalid CV");
        setCv(parsed);
      })
      .catch(() => setCvError("Could not load CV"));
  }, [tab, cv, profileId]);

  /* --------- Dialog State --------- */
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [deletingJob, setDeletingJob] = useState<Job | null>(null);
  const [tailorJob, setTailorJob] = useState<Job | null>(null);
  const [deleting, setDeleting] = useState(false);

  /* --------- Search, Filter, Sort State --------- */
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  const fetchJobs = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch(`/api/profiles/${profileId}/jobs`);
      const data = await res.json();
      if (res.ok && data.success) {
        setJobs(data.jobs);
      } else {
        setError(data.error || "Failed to fetch jobs");
      }
    } catch (err) {
      setError("An error occurred while fetching jobs");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [profileId]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  /* --------- Mutations --------- */
  const jobUrl = useCallback((id: string) => `/api/profiles/${profileId}/jobs/${id}`, [profileId]);

  // Stable handlers so memoized JobItemRows skip re-rendering
  const handleStatusChange = useCallback(
    async (job: Job, status: string) => {
      setJobs((list) => list.map((j) => (j.id === job.id ? { ...j, status } : j))); // optimistic
      try {
        const res = await fetch(jobUrl(job.id), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error);
        setJobs((list) => list.map((j) => (j.id === job.id ? data.job : j)));
        setToast({ message: `Moved to ${status}`, severity: "success" });
      } catch {
        // Roll back only this job so concurrent changes to others survive
        setJobs((list) => list.map((j) => (j.id === job.id ? job : j)));
        setToast({ message: "Failed to update status", severity: "error" });
      }
    },
    [jobUrl],
  );

  const handleDuplicate = useCallback(
    async (job: Job) => {
      try {
        const res = await fetch(`${jobUrl(job.id)}/duplicate`, { method: "POST" });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error);
        setJobs((list) => [data.job, ...list]);
        setToast({ message: "Application duplicated", severity: "success" });
      } catch {
        setToast({ message: "Failed to duplicate application", severity: "error" });
      }
    },
    [jobUrl],
  );

  const handleDelete = async () => {
    if (!deletingJob) return;
    setDeleting(true);
    try {
      const res = await fetch(jobUrl(deletingJob.id), { method: "DELETE" });
      if (!res.ok) throw new Error();
      setJobs((list) => list.filter((j) => j.id !== deletingJob.id));
      setToast({ message: "Application deleted", severity: "success" });
      setDeletingJob(null);
    } catch {
      setToast({ message: "Failed to delete application", severity: "error" });
    } finally {
      setDeleting(false);
    }
  };

  /* --------- Filter & Sort Logic --------- */
  const counts = useMemo(() => {
    const c: Record<string, number> = { All: jobs.length };
    for (const j of jobs) c[j.status] = (c[j.status] ?? 0) + 1;
    return c;
  }, [jobs]);

  // Typing stays responsive; the filter catches up in a low-priority render
  const deferredQuery = useDeferredValue(searchQuery);
  const filteredJobs = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const result = jobs.filter(
      (j) =>
        (statusFilter === "All" || j.status === statusFilter) &&
        (!q ||
          j.role.toLowerCase().includes(q) ||
          j.company.toLowerCase().includes(q) ||
          (j.notes ?? "").toLowerCase().includes(q)),
    );
    result.sort((a, b) => {
      if (sortBy === "oldest") return time(a.appliedAt) - time(b.appliedAt);
      if (sortBy === "updated") return time(b.updatedAt) - time(a.updatedAt);
      if (sortBy === "company") return a.company.localeCompare(b.company);
      if (sortBy === "role") return a.role.localeCompare(b.role);
      return time(b.appliedAt) - time(a.appliedAt);
    });
    return result;
  }, [jobs, deferredQuery, statusFilter, sortBy]);

  // Include any legacy status not in the pipeline so its jobs stay filterable
  const statusChips = [
    "All",
    ...JOB_STATUSES,
    ...Object.keys(counts).filter(
      (s) => s !== "All" && !(JOB_STATUSES as readonly string[]).includes(s),
    ),
  ];

  const openJob = useCallback(
    (jobId: string) => router.push(`/profiles/${profileId}/jobs/${jobId}/cv`),
    [router, profileId],
  );
  const openEdit = useCallback((j: Job) => {
    setEditingJob(j);
    setDialogOpen(true);
  }, []);

  const openCreate = () => {
    setEditingJob(null);
    setDialogOpen(true);
  };

  return (
    <Box>
      <Stack
        direction="row"
        sx={{ alignItems: "center", gap: 1, mb: 1, borderBottom: 1, borderColor: "divider" }}
      >
        <IconButton
          size="small"
          aria-label="Back to profiles"
          onClick={() => router.push("/profiles")}
          sx={{ color: "text.secondary" }}
        >
          <ArrowBackIcon fontSize="small" />
        </IconButton>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{ flexGrow: 1, minHeight: 36, "& .MuiTab-root": { minHeight: 36, py: 0 } }}
        >
          <Tab value="jobs" label="Applications" />
          <Tab value="cv" label="CV" />
        </Tabs>
        <Button
          size="small"
          variant="outlined"
          startIcon={<EditIcon />}
          onClick={() => router.push(`/profiles/${profileId}/edit`)}
          sx={{
            borderColor: "rgba(16, 185, 129, 0.4)",
            color: "#10b981",
            "&:hover": { borderColor: "#10b981", bgcolor: "rgba(16, 185, 129, 0.05)" },
          }}
        >
          Edit
        </Button>
        <Button size="small" variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Track Job
        </Button>
      </Stack>

      {tab === "cv" && (
        <Box sx={{ mb: 1 }}>
          {cvError ? (
            <Alert severity="error">{cvError}</Alert>
          ) : cv ? (
            <>
              <Button
                variant="contained"
                startIcon={<EditIcon />}
                onClick={() => router.push(`/profiles/${profileId}/edit`)}
                sx={{ mb: 1 }}
              >
                Edit CV
              </Button>
              <PreviewStep data={cv} />
            </>
          ) : (
            <Skeleton variant="rounded" height={480} />
          )}
        </Box>
      )}

      {tab === "jobs" && (
        <>
          {error && (
            <Alert
              severity="error"
              sx={{ mb: 1 }}
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => {
                    setLoading(true);
                    fetchJobs();
                  }}
                >
                  Retry
                </Button>
              }
            >
              {error}
            </Alert>
          )}

          {/* Status pipeline chips + search/sort */}
          {!loading && jobs.length > 0 && (
            <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1, mb: 1.5 }}>
              <Stack
                direction="row"
                role="group"
                aria-label="Filter by status"
                sx={{ flexWrap: "wrap", gap: 0.5, flexGrow: 1 }}
              >
                {statusChips.map((s) => {
                  const selected = statusFilter === s;
                  const color = STATUS_COLORS[s] ?? "#10b981";
                  return (
                    <Chip
                      key={s}
                      size="small"
                      label={`${s} · ${counts[s] ?? 0}`}
                      onClick={() => setStatusFilter(s)}
                      aria-pressed={selected}
                      variant={selected ? "filled" : "outlined"}
                      sx={{
                        fontWeight: 600,
                        borderColor: `${color}55`,
                        color: selected ? "#09090b" : color,
                        bgcolor: selected ? color : "transparent",
                        "&:hover": { bgcolor: selected ? `${color}dd` : `${color}1a` },
                      }}
                    />
                  );
                })}
              </Stack>
              <TextField
                size="small"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                slotProps={{
                  htmlInput: { "aria-label": "Search applications" },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: "text.secondary", fontSize: 18 }} />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{ width: { xs: "100%", sm: 200 } }}
              />
              <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 170 } }}>
                <InputLabel id="sort-by-label">Sort By</InputLabel>
                <Select
                  labelId="sort-by-label"
                  id="sort-by"
                  value={sortBy}
                  label="Sort By"
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <MenuItem value="newest">Date Added (Newest)</MenuItem>
                  <MenuItem value="oldest">Date Added (Oldest)</MenuItem>
                  <MenuItem value="updated">Recently Updated</MenuItem>
                  <MenuItem value="company">Company (A-Z)</MenuItem>
                  <MenuItem value="role">Role (A-Z)</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          )}

          {/* Jobs List */}
          {loading ? (
            <Stack spacing={1}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} variant="rounded" height={76} />
              ))}
            </Stack>
          ) : error && jobs.length === 0 ? null : jobs.length === 0 ? (
            <Box sx={emptyStateSx}>
              <WorkOutlineIcon sx={{ fontSize: 48, color: "rgba(16,185,129,0.6)", mb: 1 }} />
              <Typography variant="h6" color="text.primary" gutterBottom>
                No job applications tracked yet
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Add a role you&apos;re interested in and let AI tailor your CV for it.
              </Typography>
              <Button variant="outlined" onClick={openCreate} startIcon={<AddIcon />}>
                Track your first job
              </Button>
            </Box>
          ) : filteredJobs.length === 0 ? (
            <Box sx={emptyStateSx}>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No applications match your current filters
              </Typography>
              <Button
                variant="text"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("All");
                }}
              >
                Clear filters
              </Button>
            </Box>
          ) : (
            <Stack spacing={1}>
              {filteredJobs.map((job) => (
                <JobItemRow
                  key={job.id}
                  job={job}
                  onClick={openJob}
                  onStatusChange={handleStatusChange}
                  onEdit={openEdit}
                  onDuplicate={handleDuplicate}
                  onDelete={setDeletingJob}
                />
              ))}
            </Stack>
          )}
        </>
      )}

      <NewJobDialog
        open={dialogOpen}
        profileId={profileId}
        job={editingJob}
        onClose={(success, created) => {
          setDialogOpen(false);
          if (success && !editingJob && created?.jobDescription) setTailorJob(created);
          if (success) {
            setToast({
              message: editingJob ? "Application updated" : "Application added",
              severity: "success",
            });
            fetchJobs();
          }
        }}
      />

      <ConfirmDialog
        open={!!tailorJob}
        title="Tailor your CV?"
        message={
          tailorJob && (
            <>
              Added <strong>{tailorJob.role}</strong> at <strong>{tailorJob.company}</strong>. Want
              AI to update your CV to match this job description?
            </>
          )
        }
        confirmLabel="Yes, tailor it"
        onConfirm={() => {
          const id = tailorJob?.id;
          setTailorJob(null);
          if (id) router.push(`/profiles/${profileId}/jobs/${id}/cv?tailor=1`);
        }}
        onClose={() => setTailorJob(null)}
      />

      <ConfirmDialog
        open={!!deletingJob}
        title="Delete application?"
        message={
          deletingJob && (
            <>
              <strong>{deletingJob.role}</strong> at <strong>{deletingJob.company}</strong> and its
              tailored CV will be permanently deleted.
            </>
          )
        }
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeletingJob(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </Box>
  );
}
