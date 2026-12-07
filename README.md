# RecruitKr candidate app

The Android app (and web build) job seekers use to find jobs, upload their resume,
apply, and chat with RecruitKr recruiters. Built with React Native + Expo (SDK 54).

## How it fits together

```
RecruitKr app ──► api.recruitkr.com (Recruitkr-Web/backend) ──► MongoDB recruitkr_os ◄── RecruitKr OS
```

- The app uses the **same backend and accounts as recruitkr.com**. A candidate can log in
  to either with the same email and password.
- **Resumes** go to ImageKit (`/recruitkr/resumes`, copied to Google Drive) and are
  attached to the candidate profile. Applying needs an uploaded resume.
- **Applications** are created in `recruitkr_os.applications`, so the OS sees them at once.
- **Messages**: every candidate has one thread with the RecruitKr team
  (`GET /api/v1/conversations/team`). Recruiters answer from the OS Chat page,
  section "Candidates". Replies arrive live over socket.io.

`backend/` is the old Node API (recruitkr-api on Render) used by app versions up to
1.1.0. Version 1.2.0 no longer calls it; keep it running until every user has updated.

## Code map (`mobile/src`)

| Folder | What |
|---|---|
| `api/` | `client.js` (axios, token refresh), `index.js` (every endpoint the app calls) |
| `state/` | session (login, profile, resume, applications), i18n (English + Hindi), snackbar |
| `ui/` | `theme.js` design tokens, `kit.js` shared components, `ResumeBox.js` |
| `screens/` | `auth`, `jobs` (list, detail, apply sheet), `applied`, `chat`, `profile` |
| `navigation/` | sign-in stack, resume step after sign-up, four tabs |

Design rules: colours and sizes only from `ui/theme.js`; one green main action per
screen; every list has loading, empty and error states; strings live in
`state/i18n.js` as whole sentences in both languages.

## Run

```
cd mobile
npm install
npx expo start            # Expo Go on a phone
npx expo start --web      # browser
EXPO_PUBLIC_API_ORIGIN=http://localhost:5000 npx expo start   # against a local backend
```

## Release

```
cd mobile
eas build --platform android --profile production   # versionCode auto-increments
```
Upload the `.aab` in Play Console. Version 1.2.0 needs the backend changes from
Recruitkr-Web branch `feat/app-team-chat` deployed first (team chat, account deletion).
