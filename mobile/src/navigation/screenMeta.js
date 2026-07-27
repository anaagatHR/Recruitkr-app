import { Platform } from "react-native";

// Descriptive browser-tab titles per route. Without these, react-native-web
// falls back to the bare route name ("Login", "Register"), which reads as a
// generic, un-branded tab. Keyed by route name across every navigator.
export const SCREEN_TITLES = {
  Welcome: "RecruitKR — Find Your Dream Job",
  Login: "Login | RecruitKR",
  Register: "Sign Up | RecruitKR — Find Your Dream Job",
  Jobs: "Jobs | RecruitKR",
  JobList: "Browse Jobs | RecruitKR",
  JobDetail: "Job Details | RecruitKR",
  Internships: "Internships | RecruitKR",
  InternList: "Internships | RecruitKR",
  Companies: "Companies Hiring | RecruitKR",
  Company: "Companies Hiring | RecruitKR",
  CompanyDetail: "Company Profile | RecruitKR",
  Applications: "My Applications | RecruitKR",
  Saved: "Saved Jobs | RecruitKR",
  Profile: "My Profile | RecruitKR",
  Account: "My Profile | RecruitKR",
  EditProfile: "Edit Profile | RecruitKR",
  ResumeBuilder: "Resume Builder | RecruitKR",
  Notifications: "Notifications | RecruitKR",
  Conversations: "Messages | RecruitKR",
  Chat: "Messages | RecruitKR",
  AI: "AI Career Assistant | RecruitKR",
  // Employer side
  MyJobs: "My Job Posts | RecruitKR",
  "My Jobs": "My Job Posts | RecruitKR",
  PostJob: "Post a Job | RecruitKR",
  "Post Job": "Post a Job | RecruitKR",
  Applicants: "Applicants | RecruitKR",
};

// Per-page meta descriptions for the public/entry pages that matter for SEO and
// link previews. Other routes fall back to the default below.
export const SCREEN_DESCRIPTIONS = {
  Welcome:
    "RecruitKR connects job seekers with verified employers. Search jobs, apply in one tap, and track your applications live — free to use.",
  Login: "Log in to RecruitKR to apply for verified jobs and track your applications.",
  Register:
    "Create a free RecruitKR account to find verified jobs, apply in one tap, and get hired faster.",
  Companies: "Discover verified companies actively hiring on RecruitKR.",
  Internships: "Find verified internships and kickstart your career with RecruitKR.",
};

const DEFAULT_TITLE = "RecruitKR — Find Your Dream Job";
const DEFAULT_DESCRIPTION =
  "RecruitKR is a job portal connecting candidates with verified employers. Find your dream job today.";

// Formatter handed to NavigationContainer's `documentTitle`. A screen can still
// override via its own `options.title`; otherwise we use the map above.
export function formatDocumentTitle(options, route) {
  return options?.title ?? SCREEN_TITLES[route?.name] ?? DEFAULT_TITLE;
}

// react-native-web does not manage <meta> tags, so set the description manually
// on the active route. No-op on native (there is no document).
export function setMetaDescription(routeName) {
  if (Platform.OS !== "web" || typeof document === "undefined") return;
  const content = SCREEN_DESCRIPTIONS[routeName] || DEFAULT_DESCRIPTION;
  let tag = document.querySelector('meta[name="description"]');
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("name", "description");
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}
