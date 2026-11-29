# Saarathi — Baseline Status Report (Phase Zero)

**Recorded:** 2026-11-29  
**Baseline Commit:** `2a5de9c` (`feat: add production monitoring, Redis caching, Celery workers, and deployment CI/CD workflows`)

---

## 1. Web Application (`saarathi-web`)
| Check | Command | Result | Notes |
|---|---|---|---|
| TypeScript Check | `npm run lint:types --workspace=saarathi-web` | **PASSED** | 0 errors |
| Production Build | `npm run build --workspace=saarathi-web` | **PASSED** | Built in 14.05s (`vite v6.4.3`) |
| Unit Tests | `npm test --workspace=saarathi-web` | **PASSED** | 30 test files, 121 tests passed (`vitest`) |
| ESLint | `npm run lint --workspace=saarathi-web` | **FAILED** | 14 errors, 1 warning (pre-existing: `firebase-messaging-sw.js` `no-undef` on `self`, 3 `no-empty` blocks in `App.tsx`, `KairoAssistantWidget.tsx`, `AIChatView.tsx`, 1 hook dep warning in `MLInsightsCard.tsx`) |

## 2. Shared Packages
| Workspace | Check | Result | Notes |
|---|---|---|---|
| `@saarathi/api` | `npm test --workspace=@saarathi/api` | **SKIPPED** | No `"test"` script in `packages/api/package.json` |
| `@saarathi/store` | `npm test --workspace=@saarathi/store` | **SKIPPED** | No `"test"` script in `packages/store/package.json` |

## 3. Backend (`backend/`)
| Check | Command | Result | Notes |
|---|---|---|---|
| Kairo Assistant Tests | `python -m pytest backend/tests/test_kairo_assistant.py -q` | **PASSED** | 5 passed in 1.08s |
| `.venv` Python | `.\.venv\Scripts\python.exe -m pytest ...` | **FAILED** | `pytest` not installed in `.venv` (system `python` has `pytest`) |
