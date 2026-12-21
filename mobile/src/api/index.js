import { Platform } from "react-native";
import http from "./client";

const data = (res) => res.data?.data;

/** Multipart part for a picked file; web pickers hand back a real File. */
function filePart(file) {
  if (Platform.OS === "web" && file.file) return file.file;
  return { uri: file.uri, name: file.name || "resume.pdf", type: file.mimeType || "application/pdf" };
}

export const auth = {
  login: (email, password) =>
    http.post("/api/auth/login", { email, password, role: "candidate" }).then(data),
  googleExchange: (code, verifier) => http.post("/api/auth/oauth/exchange", { code, verifier }).then(data),
  register: ({ fullName, email, mobile, password }) =>
    http.post("/api/auth/register/candidate", { fullName, email, mobile, password }).then(data),
  forgotPassword: (email) => http.post("/api/auth/forgot-password", { email }),
  logout: (refreshToken) => http.post("/api/auth/logout", { refreshToken }).catch(() => {}),
  deleteAccount: (password) => http.delete("/api/v1/users/me", { data: password ? { password } : {} }),
};

export const profile = {
  me: () => http.get("/api/v1/users/candidate/me").then(data),
  update: (patch) => http.patch("/api/v1/users/candidate/me", patch).then(data),
  completion: () => http.get("/api/v1/users/candidate/profile-completion").then(data),
};

export const resume = {
  /** The candidate's current resume, or null when they have none. */
  mine: () =>
    http
      .get("/api/v1/resumes/mine")
      .then(data)
      .catch((e) => {
        if (e.status === 404) return null;
        throw e;
      }),

  /**
   * Upload a PDF to storage, then attach it to the profile. Two calls, the same
   * way the website does it; the old file is removed by the server.
   */
  async upload(file, onProgress) {
    const form = new FormData();
    form.append("folder", "resumes");
    form.append("file", filePart(file));
    const uploaded = await http
      .post("/api/uploads/file", form, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 120000,
        onUploadProgress: (e) => e.total && onProgress?.(e.loaded / e.total),
      })
      .then((res) => res.data?.data || res.data);
    await profile.update({
      resumeType: "uploaded",
      resumeUrl: uploaded.url,
      resumeFileId: uploaded.fileId,
      resumeFileName: file.name || uploaded.name || "Resume.pdf",
    });
    return uploaded;
  },
};

export const jobs = {
  list: ({ q = "", location = "", page = 1 } = {}) =>
    http
      .get("/api/v1/jobs", { params: { q: q || undefined, location: location || undefined, page, limit: 20 } })
      .then((res) => ({ items: res.data?.data || [], meta: res.data?.meta || {} })),
  get: (id) => http.get(`/api/v1/jobs/${id}`).then(data),
  apply: (jobId, note, idempotencyKey) =>
    http
      .post(
        "/api/v1/jobs/apply",
        { jobId, ...(note ? { note } : {}), declarationAccepted: true },
        { headers: { "Idempotency-Key": idempotencyKey || `${jobId}-${Date.now()}` } }
      )
      .then(data),
  myApplications: () => http.get("/api/v1/jobs/applications/mine").then(data),
};

export const chat = {
  /** The candidate's thread with the RecruitKr team (created on first open). */
  teamThread: () => http.get("/api/v1/conversations/team").then(data),
  messages: (conversationId) => http.get(`/api/v1/conversations/${conversationId}/messages`).then(data),
  send: (conversationId, body) =>
    http.post(`/api/v1/conversations/${conversationId}/messages`, { body }).then(data),
  sendFile: (conversationId, file, body = "") => {
    const form = new FormData();
    if (body) form.append("body", body);
    form.append("file", filePart(file));
    return http
      .post(`/api/v1/conversations/${conversationId}/messages`, form, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 120000,
      })
      .then(data);
  },
  markRead: (conversationId) => http.post(`/api/v1/conversations/${conversationId}/read`).catch(() => {}),
};
