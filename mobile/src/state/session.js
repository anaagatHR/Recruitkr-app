import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { auth, jobs, profile as profileApi, resume as resumeApi } from "../api";
import { loadTokens, saveTokens, setSessionExpiredHandler } from "../api/client";
import { connectSocket, disconnectSocket, onLive } from "../lib/socket";

/**
 * Who is logged in, plus the candidate data most screens need: profile,
 * resume, profile completion and which jobs they've applied to. Kept in one
 * place so uploading a resume on one screen updates every other screen.
 */
const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [status, setStatus] = useState("loading"); // loading | out | in
  const [profile, setProfile] = useState(null);
  const [resume, setResume] = useState(null);
  const [completion, setCompletion] = useState(null);
  const [applications, setApplications] = useState([]);
  const [isNewAccount, setIsNewAccount] = useState(false);

  const refreshProfile = useCallback(async () => {
    const [p, r, c] = await Promise.all([
      profileApi.me().catch(() => null),
      resumeApi.mine().catch(() => null),
      profileApi.completion().catch(() => null),
    ]);
    if (p) setProfile(p);
    setResume(r && r.resumeType === "uploaded" && r.resumeUrl ? r : null);
    if (c) setCompletion(c);
    return { profile: p, resume: r, completion: c };
  }, []);

  const refreshApplications = useCallback(async () => {
    const list = await jobs.myApplications();
    setApplications(Array.isArray(list) ? list : []);
    return list;
  }, []);

  const enter = useCallback(async () => {
    setStatus("in");
    connectSocket();
    refreshProfile();
    refreshApplications().catch(() => {});
  }, [refreshProfile, refreshApplications]);

  const reset = useCallback(() => {
    disconnectSocket();
    setProfile(null);
    setResume(null);
    setCompletion(null);
    setApplications([]);
    setStatus("out");
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(reset);
    loadTokens().then((tok) => (tok?.accessToken ? enter() : setStatus("out")));
  }, [enter, reset]);

  // Status changes made by a recruiter arrive live.
  useEffect(() => {
    if (status !== "in") return undefined;
    return onLive("application-updated", () => refreshApplications().catch(() => {}));
  }, [status, refreshApplications]);

  const login = useCallback(
    async (email, password) => {
      const res = await auth.login(email.trim().toLowerCase(), password);
      if (res?.user?.role && res.user.role !== "candidate") {
        throw new Error("This app is for job seekers. Employers can log in at recruitkr.com.");
      }
      await saveTokens(res);
      setIsNewAccount(false);
      await enter();
    },
    [enter]
  );

  const register = useCallback(
    async (form) => {
      const res = await auth.register({ ...form, email: form.email.trim().toLowerCase() });
      await saveTokens(res);
      setIsNewAccount(true);
      await enter();
    },
    [enter]
  );

  const logout = useCallback(async () => {
    const tok = await loadTokens();
    auth.logout(tok?.refreshToken);
    await saveTokens(null);
    reset();
  }, [reset]);

  const deleteAccount = useCallback(
    async (password) => {
      await auth.deleteAccount(password);
      await saveTokens(null);
      reset();
    },
    [reset]
  );

  const uploadResume = useCallback(
    async (file, onProgress) => {
      await resumeApi.upload(file, onProgress);
      await refreshProfile();
    },
    [refreshProfile]
  );

  const appliedJobIds = useMemo(() => {
    const ids = new Set();
    for (const a of applications) {
      const ref = a.jobId;
      const id = (ref && typeof ref === "object" ? ref._id || ref.id : ref) || a.sourceJobId;
      if (id) ids.add(String(id));
    }
    return ids;
  }, [applications]);

  const value = {
    status,
    profile,
    resume,
    completion,
    applications,
    appliedJobIds,
    isNewAccount,
    finishOnboarding: () => setIsNewAccount(false),
    login,
    register,
    logout,
    deleteAccount,
    uploadResume,
    refreshProfile,
    refreshApplications,
    setProfile,
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
