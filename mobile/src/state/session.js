import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as Crypto from "expo-crypto";
import * as WebBrowser from "expo-web-browser";
import { auth, jobs, profile as profileApi, resume as resumeApi } from "../api";
import { API_ORIGIN, loadTokens, saveTokens, setSessionExpiredHandler } from "../api/client";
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

  const signIn = useCallback(
    async (res) => {
      if (res?.user?.role && res.user.role !== "candidate") {
        throw new Error("This app is for job seekers. Employers can log in at recruitkr.com.");
      }
      await saveTokens(res);
      setIsNewAccount(false);
      await enter();
    },
    [enter]
  );

  const login = useCallback(
    async (email, password) => signIn(await auth.login(email.trim().toLowerCase(), password)),
    [signIn]
  );

  /**
   * Google sign-in through the backend (PKCE-style): the browser gets only the
   * challenge, the backend hands back a one-time code, and the code plus the
   * verifier are swapped for tokens. Throws an Error with `.oauth` = the
   * backend's reason; returns quietly when the person closes the browser.
   */
  const loginWithGoogle = useCallback(async () => {
    const verifier = Array.from(Crypto.getRandomBytes(32), (b) => b.toString(16).padStart(2, "0")).join("");
    const challenge = (await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier)).toLowerCase();
    const result = await WebBrowser.openAuthSessionAsync(
      `${API_ORIGIN}/api/auth/google?app=1&challenge=${challenge}`,
      "recruitkr://oauth"
    );
    if (result.type !== "success") return;
    // RN's URL.searchParams is unreliable, so read the query by hand.
    const param = (name) => {
      const m = result.url.match(new RegExp(`[?&]${name}=([^&#]*)`));
      return m ? decodeURIComponent(m[1]) : "";
    };
    const reason = param("error") || (param("code") ? "" : "failed");
    if (reason === "cancelled") return;
    if (reason) throw Object.assign(new Error(reason), { oauth: reason });
    await signIn(await auth.googleExchange(param("code"), verifier));
  }, [signIn]);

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
    loginWithGoogle,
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
