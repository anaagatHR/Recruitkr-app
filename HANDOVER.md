# RecruitKR — Project Guide

Ye guide poore project ko upar se neeche samjhati hai.

---

## 1. Project me 4 alag systems hain

Ye ek single app nahi hai — 4 juddi hui cheezein hain, har ek ka apna code aur hosting:

1. **Website** — recruitkr.com — public marketing site.
2. **CRM frontend** — recruitkr-business-os.vercel.app — admin/staff dashboard, Vercel pe.
3. **CRM backend** — recruitkr-business.onrender.com — CRM ka API (Python/FastAPI), Render pe.
4. **Mobile app + uska backend** — RecruitKR app (candidates + employers), Render + Play Store pe.

Ye repo (`Recruitkr-app`) sirf **#4** hai — mobile app aur uska Node backend.
Website aur CRM alag repos me hain, unka code yahan nahi hai.

In sabko jodne wala point: app se koi job pe **Apply** karta hai to application
**do jagah** save hoti hai — app ke apne backend me, aur CRM ke backend me. Isse
team ko CRM dashboard me har application dikh jaati hai.

---

## 2. Tech stack

**Mobile app** (`mobile/` folder):
- React Native + Expo (SDK 54). Ek hi code se Android app AUR web dono chalte hain.
- Navigation: React Navigation. State: React Context. Local storage: AsyncStorage. API: axios.
- Build: EAS (Expo ka cloud build).

**App backend** (`backend/` folder):
- Node.js + Express + MongoDB. Render (free plan) pe hosted.

---

## 3. Mobile app ka structure (`mobile/src/`)

- **`api/`** — server se baat karne ka code.
  - `client.js` — main backend (recruitkr-api) ka setup.
  - `business.js` — CRM backend ka setup (apply mirror ke liye).
  - `index.js` — saare API functions (authApi, jobsApi, applicationsApi, aiApi...).
- **`theme/colors.js`** — poora color system (light + dark), spacing, radius, shadow.
  Har color yahi se aata hai. Dark mode isi wajah se apne aap kaam karta hai.
- **`context/`** — global state (Auth, Theme, SavedJobs, Toast, Notifications...).
- **`navigation/`** — kaunsa screen kahan:
  - `AuthNavigator` — Welcome / Login / Register (login se pehle).
  - `CandidateNavigator` — job-seeker ke tabs (login ke baad).
  - `EmployerNavigator` — employer ke tabs.
- **`screens/`** — pages: `auth/` (Welcome, Login, Register), `candidate/`
  (JobList, JobDetail, MyApplications, ResumeBuilder, Profile...), `employer/`
  (MyJobs, PostJob, Applicants...), `shared/` (Chat).
- **`components/`** — reusable UI (JobCard, Button, Input...); `components/landing/`
  me sirf landing page ke pieces.
- **`utils/`** — helpers (recommend, resumeScore, haptics, webAnim...).

---

## 4. App backend (`backend/src/`)

- `models/` — MongoDB schemas (User, Job, Application, Message).
- `controllers/` — API ka logic. `routes/` — URL se controller ka mapping.
- Application status ka pipeline: **applied → shortlisted → interview → hired**,
  aur **rejected** kisi bhi point pe.
- Deploy: GitHub pe push karne pe Render auto-deploy karta hai (`backend/render.yaml` config).

---

## 5. Main features — kahan aur kaise bane

**A) My Applications dashboard**
- Screen: `screens/candidate/MyApplicationsScreen.js`.
- Applied jobs ki list, har ek pe status badge + progress timeline.
- Stage config ek jagah: `utils/applicationStages.js`. Timeline: `components/ApplicationTimeline.js`.
- Data `applicationsApi.mine()` se aata hai.

**B) Job Recommendations ("Recommended for you")**
- Logic: `utils/recommend.js` — rule-based scoring (skills, location, category,
  jobType, freshness). Past applications se seekhta hai.
- UI: `components/RecommendedRail.js` — home aur dashboard dono pe.
- `getRecommendations()` ek hi function hai — future me real AI API se replace ho sakta hai.

**C) Resume Builder + Score**
- Screen: `screens/candidate/ResumeBuilderScreen.js` — 5-step wizard.
- Score logic: `utils/resumeScore.js` (0-100 + tips). PDF: `utils/resumeHtml.js` + expo-print.
- Draft AsyncStorage me autosave hota hai.

**D) Apply flow (dual-write)**
- Kahan: `screens/candidate/JobDetailScreen.js` → `submitApplication()`.
- Pehle app ke backend me save (await hota hai — dashboard/employer isi se padhte hain),
  phir CRM me mirror (await nahi — CRM cold ho to bhi apply na ruke).
- Data convert karne ka mapper: `api/business.js` → `toApplyBody()`.

**E) Landing page**
- Screen: `screens/auth/WelcomeScreen.js` — sabse bada file, public landing.
- Sections: hero + search, filters, categories, latest jobs, companies,
  testimonials, FAQ, CTA card, footer. Login se pehle dikhta hai.

---

## 6. Build aur deploy

**Mobile app (Android):**
```
cd mobile
eas build --platform android --profile production
```
- `eas.json` me `autoIncrement: true` hai — har build pe versionCode apne aap badhta hai.
- Abhi: version 1.1.0, versionCode 2. Build EAS cloud pe banta hai (~15-20 min), phir `.aab` milti hai.

**Play Store:** `.aab` Play Console me upload → rollout. Har update = naya build + naya upload.

**Backend:** GitHub push → Render auto-deploy.

---

## 7. Kuch zaroori technical baatein

- **Web pe animations:** react-native-web me native animation module nahi hota,
  isliye har animation `isWeb` check karti hai (`utils/webAnim.js`) — web pe CSS
  use karti hai ya skip karti hai. Web pe infinite animation loop nahi chalao,
  warna app hang ho jaata hai.
- **Alert web pe:** react-native-web me `Alert` khud kaam nahi karta; `utils/webAlert.js`
  isko browser ke confirm/alert se chala deta hai (App.js me load hota hai).
- **Cold start:** Render free plan pe backend 15 min baad so jaata hai; pehli request
  30-50s leti hai, tab tak "Server is waking up" dikhta hai. Dev mode me test ke liye
  mock jobs dikhte hain (production users ko nahi).
- **Do backend:** recruitkr-api = app ka backend; recruitkr-business = CRM ka backend.
  App sirf apply ko CRM me mirror karta hai.
- **Colors:** hamesha `theme/colors.js` ke tokens use hote hain, hardcoded hex nahi
  (warna dark mode toot jaata hai). Sirf brand gradient (blue→green) aur resume "paper"
  hamesha fixed rehte hain.
- **Filters:** server-side filter hote hain — chip badalne pe API ko jobType jaata
  hai aur jobs dobara fetch hote hain.

---

## 8. Abhi bacha hua kaam

- Backend Render pe deploy confirm karo (`interview` status ke liye).
- Render cold-start fix (paid plan ya cron ping se server jaga rakho).
- Play Store pe naya build (1.1.0) rollout karo.
- CRM ke jobs app me dikhane ke liye sync (abhi app apne backend ke jobs dikhata hai).
- Bahut saare UI changes abhi uncommitted hain — test karke commit karna.

---

## 9. Naye developer ka pehla step

```
cd mobile
npm install
npx expo start --web     # browser me test
npx expo start           # phone pe Expo Go se test
```
- Backend URL `mobile/app.json` → `extra.apiUrl` me hai.
- Har file me comments hain jo "kyun aisa kiya" explain karte hain — detail wahan milegi.
