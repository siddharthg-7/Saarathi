# Saarathi — #BuildHybridAI 2026 Submission Checklist

## 1. Repository & Legal Requirements
- [x] Root open-source `LICENSE` (MIT) added ([LICENSE](file:///c:/project-self-1/Saarathi/LICENSE)).
- [x] Existing-project hackathon changes documented ([docs/HACKATHON_CHANGES.md](file:///c:/project-self-1/Saarathi/docs/HACKATHON_CHANGES.md)).
- [x] No `.env`, debug tokens, or private credentials tracked in Git (`git ls-files` verified; `.gitignore` verified).
- [ ] Commit and push all new/modified files to public GitHub repo (`https://github.com/siddharthg-7/Saarathi`).

## 2. Technical Implementation & Verification
- [x] Firebase AI Logic (`firebase/ai` v12.17.0) integrated in runtime code ([packages/api/src/hybridAiService.ts](file:///c:/project-self-1/Saarathi/packages/api/src/hybridAiService.ts)).
- [x] Firebase App Check (`ReCaptchaEnterpriseProvider` / `ReCaptchaV3Provider`) initialized before AI Logic, with `!isProdEnv` debug-token guard ([packages/api/src/firebase.ts](file:///c:/project-self-1/Saarathi/packages/api/src/firebase.ts)).
- [x] Kairo user-approved action execution wired to existing stores ([apps/web/src/App.tsx](file:///c:/project-self-1/Saarathi/apps/web/src/App.tsx)).
- [x] Hybrid observability panel (`HybridStatusPanel`) in both Kairo widget and AI Chat view.
- [x] TypeScript check (`0 errors`), Vite production build (`4.31s`), Vitest (`31 files, 128 tests passed`), and backend Kairo pytest (`5 passed`).
- [x] Live Chrome Test A (On-device) & Test B (Cloud) verified with screenshots.
- [ ] Live Chrome Test C (Automatic fallback in profile without Gemini Nano) verified.
- [ ] Live Chrome Test D — Stage 1 (Offline `only_on_device` inference + local persistence while disconnected) & Stage 2 (Eventual sync upon reconnection) verified.

## 3. Documentation, Deployment & Devpost Deliverables
- [x] Update root [README.md](file:///c:/project-self-1/Saarathi/README.md) with the **Adaptive Hybrid Intelligence (#BuildHybridAI 2026)** section (problem statement, architecture diagram, Firebase AI Logic, App Check, offline limitations, setup, env vars, testing, hackathon changes, and MIT license).
- [ ] Deploy `apps/web` to production hosting (Vercel config in `apps/web/vercel.json` ready), add production domain to Google Cloud reCAPTCHA Enterprise, and set `VITE_FIREBASE_APPCHECK_SITE_KEY` in production env (do **not** set `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN` in production).
- [ ] Record 3-minute YouTube demo following [docs/DEMO_SCRIPT.md](file:///c:/project-self-1/Saarathi/docs/DEMO_SCRIPT.md).
- [ ] Submit project, GitHub link, live URL, screenshots, and YouTube demo on Devpost before **Nov 30, 2026, 2:00 PM PT (Dec 1, 2026, 3:30 AM IST)**.
