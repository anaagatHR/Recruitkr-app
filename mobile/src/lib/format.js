/**
 * Helpers that turn raw API data into what a candidate should read.
 * Job data is often sparse ("Location not shared", "Not specified"), so
 * placeholders are dropped rather than shown.
 */
const PLACEHOLDERS = new Set([
  "",
  "not specified",
  "location not shared",
  "not provided",
  "n/a",
  "na",
  "-",
]);

export const clean = (v) => {
  const s = typeof v === "string" ? v.trim() : "";
  return PLACEHOLDERS.has(s.toLowerCase()) ? "" : s;
};

/** "store manager" -> "Store manager"; leaves mixed-case titles alone. */
export function titleCase(s) {
  const t = clean(s);
  if (!t) return "";
  if (t !== t.toLowerCase()) return t;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function jobView(job = {}) {
  return {
    id: job._id || job.id,
    title: titleCase(job.jobTitle || job.title) || "Job opening",
    company: clean(job.companyName || job.company),
    location: clean(job.jobLocation || job.location),
    type: clean(job.employmentType),
    experience: clean(job.experienceRequired),
    qualification: clean(job.qualification),
    description: clean(job.description),
    requirements: (job.requirements || []).map(clean).filter(Boolean),
    responsibilities: (job.responsibilities || []).map(clean).filter(Boolean),
    skills: (job.skills || []).map(clean).filter(Boolean),
    salary: salaryText(job),
    deadline: clean(job.applicationDeadline),
    createdAt: job.createdAt,
    canApply: job.canApply !== false && !job.isExpired,
  };
}

function salaryText(job) {
  const min = Number(job.salaryMin ?? job.minSalaryLpa ?? job.ctcMin);
  const max = Number(job.salaryMax ?? job.maxSalaryLpa ?? job.ctcMax);
  if (typeof job.salary === "string" && clean(job.salary)) return clean(job.salary);
  if (min > 0 && max > 0) return `₹${min}–${max} LPA`;
  if (min > 0) return `From ₹${min} LPA`;
  return "";
}

export function timeAgo(date, t) {
  if (!date) return "";
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return t("time.now");
  if (diff < 3600) return t("time.minutes", { n: Math.floor(diff / 60) });
  if (diff < 86400) return t("time.hours", { n: Math.floor(diff / 3600) });
  const days = Math.floor(diff / 86400);
  if (days < 30) return t("time.days", { n: days });
  return formatDate(date);
}

export function formatDate(date) {
  if (!date) return "";
  return new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatTime(date) {
  if (!date) return "";
  return new Date(date).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

/** Application pipeline used by the website and the OS. */
export const STAGES = ["applied", "under-review", "screening", "interview", "offer", "hired"];

export function stageTone(status) {
  if (status === "hired" || status === "offer") return "success";
  if (status === "rejected") return "danger";
  if (status === "interview") return "info";
  return "pending";
}

export function normaliseStatus(s) {
  const v = String(s || "applied").toLowerCase();
  if (v === "pending") return "applied";
  if (v === "reviewing" || v === "reviewed") return "under-review";
  if (v === "shortlisted") return "screening";
  if (v === "offered") return "offer";
  return STAGES.includes(v) || v === "rejected" ? v : "applied";
}

export function firstName(name) {
  return clean(name).split(/\s+/)[0] || "";
}
