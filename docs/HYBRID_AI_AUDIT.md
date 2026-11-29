# Saarathi — Hybrid AI Architecture Audit (Phase Zero)

**Audit Date:** 2026-11-29  
**Target Competition:** Google #BuildHybridAI 2026  
**Primary Target:** Web / Chrome (`apps/web`)  

---

## 1. Repository Directory Structure
- `apps/web/` — Vite + React 19 + TypeScript + Tailwind CSS web application (`saarathi-web`)
- `apps/mobile/` — Expo / React Native mobile application (`@saarathi/mobile`)
- `packages/api/` — Shared Firebase client, REST/WebSocket API clients, resilience, notifications, telemetry (`@saarathi/api`)
- `packages/store/` — Shared Zustand state stores (`@saarathi/store`)
- `packages/types/` — Shared TypeScript interfaces (`@saarathi/types`)
- `packages/utils/` — Shared constants and formatters (`@saarathi/utils`)
- `backend/` — FastAPI Python backend (`app/main.py`, `app/api/`, `app/services/`, `tests/`)
- `docs/` — Architecture, roadmap, and audit documentation
- `rules-tests/` — Firestore security rules unit tests

---

## 2. Entry Points
- **Web Application Entry:** `apps/web/src/main.tsx` -> `apps/web/src/App.tsx`
- **Mobile Application Entry:** `apps/mobile/app/` (Expo Router) with `apps/mobile/src/config/firebase.ts`
- **Backend Entry:** `backend/app/main.py` (FastAPI with `auth`, `ml`, `brain_dump`, `kairo`, `telemetry`, `analytics`, `xai`, `memory`, `resilience` routers)

---

## 3. Existing AI Execution Pathways & Model Providers
- **Kairo Chat (Web):** `packages/store/src/useKairoStore.ts` -> connects via WebSocket (`ws://.../v1/kairo/chat/ws`) or falls back to REST (`packages/api/src/kairoApi.ts` -> `POST /v1/kairo/chat`), and if both fail, returns a hardcoded mock string (`source: 'kairo-local-engine'`). **STATUS: PARTIALLY WORKING / MOCKED FALLBACK** (requires FastAPI backend; no Firebase AI Logic client integration yet).
- **Backend AI Orchestration:** `backend/app/api/kairo.py` -> `backend/app/services/ai_service.py` (Groq + Gemini cloud calls) + `backend/app/services/tool_calling.py`. **STATUS: WORKING (Backend Cloud Only)** — cannot execute on-device in the browser.
- **Voice Brain Dump:** `apps/web/src/views/BrainDumpView.tsx` -> currently uses a `mockTranscript` string in `processAudioRecording()`, sends to `/v1/brain-dump/ws` or falls back to hardcoded mock tasks. **STATUS: MOCKED / PARTIALLY WORKING**.
- **Live Voice:** `packages/store/src/useKairoStore.ts` (`LiveVoiceClient`) -> `backend/app/services/stt/gemini_live_bridge.py`. **STATUS: NOT VERIFIED** (requires live backend + Deepgram/Gemini Live keys).
- **Firebase AI Logic (`firebase/ai`):** Not yet imported or called anywhere in `apps/` or `packages/`. **STATUS: INCOMPLETE (NOT IMPLEMENTED)**.

---

## 4. Firebase Initialization, App Check, Auth & Firestore
- **Firebase Initialization:** `packages/api/src/firebase.ts` initializes `app`, `auth`, `db` (with `persistentLocalCache` + `persistentMultipleTabManager` for IndexedDB offline persistence), and `storage`. **STATUS: WORKING**.
  - *Note:* `firebaseConfig` currently contains hardcoded fallback values in `packages/api/src/firebase.ts` if `VITE_FIREBASE_*` env vars are absent.
- **Firebase App Check:** Not initialized anywhere in `packages/api/src/firebase.ts` or `apps/web/`. **STATUS: INCOMPLETE (MISSING)**.
- **Authentication:** Firebase Auth (`packages/api/src/auth.ts`, `packages/store/src/useAuthStore.ts`, `apps/web/src/components/AuthModal.tsx`). **STATUS: WORKING**.
- **Firestore Security Rules:** `firestore.rules` enforces `isOwner(userId)` for `/users/{userId}/{document=**}`, `/settings/{userId}`, `/devices/{userId}/...`, `/sessions/{userId}/...`, and server-only `/audit_logs/{auditId}`. **STATUS: WORKING**.

---

## 5. Kairo Tool Execution & Productivity Stores (Blocker B Investigation)
- **Backend Tool Execution:** `backend/app/services/tool_calling.py` (`parse_and_execute_tools` / `execute_single_action`) supports:
  - `CREATE_TASK`, `UPDATE_TASK`, `COMPLETE_TASK`, `DELETE_TASK`, `CREATE_REMINDER`, `SNOOZE_REMINDER`, `CREATE_GOAL`, `RESCHEDULE_TASK`, `CREATE_MEMORY`, `START_TASK` / `START_FOCUS`.
- **Frontend Action Handling:**
  - `packages/types/src/kairo.ts` defines `KairoSuggestedAction` and `KairoMessage`.
  - `apps/web/src/components/kairo/KairoAssistantWidget.tsx` and `apps/web/src/views/AIChatView.tsx` render `suggestedActions` buttons and handle `DELETE_TASK` confirmation (`requiresConfirmation`), `COMPLETE_TASK`, `START_TASK`/`START_FOCUS`, `RESCHEDULE`, and `useKairoStore.executeAction`.
  - **Gap Identified:** `useKairoStore.setActionCallback` is not wired in `apps/web/src/App.tsx` for `CREATE_TASK`, `UPDATE_TASK`, `CREATE_REMINDER`, `SNOOZE_REMINDER`, `CREATE_GOAL`, so client-side proposed actions from Firebase AI Logic need a dedicated client-side action executor wired to `useTaskStore`, `useHabitGoalStore`, and `useNotificationStore` (with explicit user approval before execution, especially for destructive actions).
- **Offline Persistence:** `packages/store/src/useTaskStore.ts` + `packages/api/src/firebase.ts` (`persistentLocalCache` + `persistentMultipleTabManager`) + `packages/api/src/resilience/offlineAudioQueue.ts`. **STATUS: WORKING**.

---

## 6. Blocker A Investigation — Web On-Device Inference Availability
- **Installed SDK:** `firebase` `12.17.0` is already installed in root `package.json`, `apps/web/package.json`, and `packages/api/package.json`.
- **Verified SDK Exports (`node_modules/@firebase/ai/dist/ai-public.d.ts`):**
  - `getAI(app, { backend: new GoogleAIBackend() })`
  - `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE | ONLY_ON_DEVICE | PREFER_IN_CLOUD | ONLY_IN_CLOUD, onDeviceParams?, inCloudParams? })`
  - `response.inferenceSource` (`"on_device"` | `"in_cloud"`)
- **Platform Requirements & Risks:**
  - Web on-device inference requires Chrome Desktop v139+ with Gemini Nano / Prompt API available and downloaded, and model initialization/inference triggered by a user gesture.
  - When on-device inference is unavailable in the browser, `InferenceMode.PREFER_ON_DEVICE` falls back to cloud (`gemini-2.5-flash-lite` by default) and reports `response.inferenceSource === 'in_cloud'`.
  - **Observability Rule:** UI must read `response.inferenceSource` directly rather than assuming on-device execution.

---

## 7. Blocker C Investigation — Hackathon Submission Readiness
- **Missing Root License:** No `LICENSE` file exists at repository root (`c:\project-self-1\Saarathi\`). Only `apps/mobile/LICENSE` (Expo MIT) exists. **Action Required:** Add root `LICENSE` (MIT).
- **Missing Hackathon Disclosure:** No `docs/HACKATHON_CHANGES.md` exists yet to separate pre-existing Saarathi features from #BuildHybridAI 2026 additions. **Action Required:** Create `docs/HACKATHON_CHANGES.md`.
- **Security Observations:**
  - `packages/api/src/firebase.ts` has fallback Firebase web config literals (public client config, not secret keys, but should be documented).
  - `apps/web/.env` and `backend/.env` exist locally and are gitignored (`.gitignore` must be verified before any commit).
