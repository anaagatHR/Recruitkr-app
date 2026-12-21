# Team Logs Link Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A "Team Logs" link on the candidate app's Welcome screen that opens the RecruitKr OS app, or the OS in the browser when that app isn't installed.

**Architecture:** One `Pressable` under the Welcome screen's buttons. On native it calls `Linking.openURL("rkos://")` and falls back to `Linking.openURL(OS_URL)` when the promise rejects (no app handles the scheme). On web it opens `OS_URL` directly.

**Tech Stack:** Expo SDK 54, React Native 0.81, `Linking` from react-native. No new dependency.

**Spec (agreed in chat, 2026-12-20):** The old Play Store footer's "Admin" link (1.1.0, commit 14d100f) becomes "Team Logs" and leads to RecruitKr OS. That footer no longer exists in 1.2.0+, so the link goes on the Welcome screen (pre-login, where the footer was). The OS app (`com.recruitkr.os`, scheme `rkos`) is not on Play, so the fallback is the browser, not a store page. Base branch: `feat/google-signin` (1.3.0).

## Global Constraints

- OS app scheme: `rkos://` (RecruitKr-OS-App app.json `"scheme": "rkos"`).
- Fallback URL: `https://recruitkr-business-os.vercel.app` (RecruitKr-OS-App app.json `extra.osUrl`).
- Label: English "Team Logs"; Hindi "टीम लॉग्स".
- Version: `mobile/app.json` 1.3.0 → 1.3.1. versionCode stays remote (EAS autoIncrement, next = 5).

## Review Focus

1. OS app not installed (most staff phones today): tap must open the browser, never an error or a silent no-op.
2. Web preview: `rkos://` would open a dead tab; must go straight to the OS URL.
3. Hindi mode: label must be translated, not show the raw key.
4. Screen reader: link must announce as a link with its label.
5. Small phones: the extra line must not push the Create account / Log in buttons off screen.

---

### Task 1: Team Logs link on the Welcome screen

**Files:**
- Modify: `mobile/src/screens/auth.js` (constants near `PRIVACY_URL`; `WelcomeScreen` footer)
- Modify: `mobile/src/state/i18n.js` (`welcome.teamLogs` in the English and Hindi tables)
- Modify: `mobile/app.json` (`version` 1.3.1)

**Interfaces:**
- Produces: `export const OS_URL` and `function openTeamLogs(): void` in `auth.js`.

- [ ] **Step 1:** Add `OS_URL` and `openTeamLogs()` (web → `OS_URL`; native → `rkos://`, `.catch` → `OS_URL`).
- [ ] **Step 2:** Render a centered caption-style `Pressable` (`accessibilityRole="link"`) labelled `t("welcome.teamLogs")` under the Log in button.
- [ ] **Step 3:** Add `"welcome.teamLogs"` to both language tables; bump version.
- [ ] **Step 4: Verify the bundle builds.** Run: `npx expo export --platform android --output-dir <scratch>` — Expected: "Exported" with no errors. Same for `--platform web`.
- [ ] **Step 5: Verify on web preview.** Welcome screen shows "Team Logs"; tapping opens `https://recruitkr-business-os.vercel.app`; Hindi toggle shows "टीम लॉग्स".
- [ ] **Step 6: Commit** on `feat/google-signin`, push the branch.

No unit test: the mobile app has no test runner, and adding Jest for a two-branch fallback is more code than the feature. Verification is the export + web preview above; native fallback is checked on a device build.
