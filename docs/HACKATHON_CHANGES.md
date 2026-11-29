# Saarathi — #BuildHybridAI 2026 Hackathon Changes

This document explicitly separates pre-existing Saarathi functionality from new work completed for the **Google #BuildHybridAI 2026 Hackathon**.

## 1. Original Saarathi Functionality (Pre-Hackathon)
- React 19 + Vite + TypeScript web dashboard (`apps/web`) and Expo React Native mobile app (`apps/mobile`).
- Shared monorepo packages (`@saarathi/api`, `@saarathi/store`, `@saarathi/types`, `@saarathi/utils`).
- Firebase Authentication, Firestore real-time listeners, and IndexedDB offline persistence (`persistentLocalCache` + `persistentMultipleTabManager`).
- FastAPI backend (`backend/`) with Groq/Gemini cloud chat, XAI, ML risk/energy prediction, memory search, and server-side tool calling (`backend/app/services/tool_calling.py`).

## 2. New Work Completed During #BuildHybridAI 2026
1. **Architecture & Baseline Audit:**
   - Added `docs/HYBRID_AI_AUDIT.md`, `docs/BASELINE_STATUS.md`, and `docs/IMPLEMENTATION_PROGRESS.md`.
2. **Firebase App Check Initialization (`packages/api/src/firebase.ts`, `packages/api/src/config/env.ts`, `apps/web/.env.example`):**
   - Added browser-safe `initializeAppCheck` with `ReCaptchaV3Provider` and development debug token support (`VITE_FIREBASE_APPCHECK_SITE_KEY`, `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN`) initialized prior to AI Logic calls.
3. **Firebase AI Logic Hybrid Inference Service (`packages/api/src/hybridAiService.ts`):**
   - Integrated `firebase/ai` (`getAI`, `GoogleAIBackend`, `getGenerativeModel`, `InferenceMode`, `InferenceSource`).
   - Implemented `generateKairoHybridResponse` and `extractBrainDumpHybrid` with structured JSON parsing, strict action/field validation, and `DELETE_TASK` confirmation enforcement.
   - Added `checkOnDeviceAvailability()` for Chrome's built-in Prompt API (`LanguageModel` / `window.ai`) and honest `response.inferenceSource` reporting.
4. **Kairo Hybrid Integration & User-Approved Action Execution (`packages/store/src/useKairoStore.ts`, `apps/web/src/App.tsx`):**
   - Routed `useKairoStore.sendMessage` through `generateKairoHybridResponse` as the primary pathway, preserving backend fallback when not in `only_on_device` mode.
   - Wired `setActionCallback` in `apps/web/src/App.tsx` to execute approved `CREATE_TASK`, `UPDATE_TASK`, `RESCHEDULE_TASK`, `CREATE_REMINDER`, `SNOOZE_REMINDER`, and `CREATE_GOAL` actions through existing Zustand/Firestore stores.
5. **Hybrid Execution Observability UI (`apps/web/src/components/kairo/KairoAssistantWidget.tsx`):**
   - Added a restrained execution-status indicator and expandable technical details panel (mode selector, reported `inferenceSource`, browser capability, App Check status, network state, and error display).
6. **Voice Brain Dump Hybrid Integration (`apps/web/src/views/BrainDumpView.tsx`):**
   - Integrated `extractBrainDumpHybrid` as the primary structured extraction pathway while preserving offline queuing.
7. **Open-Source License:**
   - Added root-level `LICENSE` (MIT).
