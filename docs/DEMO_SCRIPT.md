# Saarathi — 3-Minute #BuildHybridAI 2026 Demo Script

**Core Scenario:** A student gives Saarathi a natural-language brain dump containing three tasks. Saarathi extracts and saves them—proving the **same task-extraction workflow** runs locally on-device, in the cloud, via automatic fallback, and offline (with eventual synchronization on reconnection).

> **Note:** Only demonstrate live browser executions. Do not present mocked unit tests as live browser runs.

---

## 0:00 – 0:25 | Introduce Saarathi & the Problem
* **Visual:** Saarathi Dashboard / Task Board, then open Kairo.
* **Narration:** *"Productivity apps shouldn't stop working when your connection drops, or send every quick note to the cloud. Saarathi is a personal productivity OS powered by Kairo. With Firebase AI Logic, Kairo runs inference on-device with Gemini Nano when available and routes to cloud Gemini (`gemini-3.5-flash-lite`) when needed."*

## 0:25 – 0:55 | Demonstrate On-Device Inference (Live Browser)
* **Visual:** Open Kairo → click **Details** → show `Inference Mode: prefer_on_device`, `Browser On-Device API: available`, `App Check` active.
* **Action:** Send: *"Extract three actionable tasks from this sentence: Complete my CN assignment, revise compiler design and submit my project tomorrow."*
* **Point Out:** Message footer shows **`On-device`**, Details shows **`Reported Source: on_device`** and **`gemini-nano (on-device)`**. Click the proposed task chips to approve them and show them on the **Task Board**.

## 0:55 – 1:25 | Demonstrate Cloud Inference (Live Browser)
* **Visual:** In **Details**, switch `Inference Mode` to **`only_in_cloud`**.
* **Action:** Send: *"Analyze my upcoming workload and generate a structured seven-day productivity plan with priorities and realistic time allocation."*
* **Point Out:** Status updates to **`Using cloud inference`**, `Reported Source: in_cloud`, `Model Used: gemini-3.5-flash-lite`, and structured action (`Set Weekly Goal`).

## 1:25 – 1:55 | Demonstrate Genuine Automatic Fallback (Live Browser)
* **Visual:** Switch to a Chrome profile / Incognito window where `Browser On-Device API` is unavailable, with `Inference Mode` kept on **`prefer_on_device`**.
* **Action:** Submit the same 3-task brain-dump prompt in Kairo.
* **Point Out:** Even with `prefer_on_device` selected, the Firebase AI Logic SDK detects local unavailability and automatically falls back to **`in_cloud`** without user intervention.

## 1:55 – 2:25 | Demonstrate Offline Local Inference & Eventual Sync (Live Browser — 2 Stages)
* **Stage 1 (Disconnected):** Back in main Chrome profile → open DevTools Network → **Offline**. Set mode to **`only_on_device`**, submit a task-extraction prompt, approve a task, and show it persisted locally on the Task Board (`Network: offline`, `Reported Source: on_device`). Also show **`only_in_cloud`** failing honestly as **`Offline`**.
* **Stage 2 (Reconnected):** Re-enable network in DevTools and show Firestore/IndexedDB synchronizing the pending local task.

## 2:25 – 2:50 | Architecture & Firebase AI Logic
* **Visual:** Show architecture diagram / `packages/api/src/hybridAiService.ts` and `packages/api/src/firebase.ts`.
* **Narration:** *"Everything runs client-side through `firebase/ai` (`getAI`, `GoogleAIBackend`, `getGenerativeModel` with `InferenceMode`), protected by Firebase App Check (`ReCaptchaEnterpriseProvider`), with strict JSON action validation and confirmation gates on destructive actions like `DELETE_TASK`."*

## 2:50 – 3:00 | Closing
* **Narration:** *"Saarathi: adaptive hybrid intelligence that respects your privacy, works offline, and scales to the cloud when you need it."*
