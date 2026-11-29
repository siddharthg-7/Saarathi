import {
  getGenerativeModel,
  InferenceMode,
  InferenceSource,
  GenerativeModel,
  HybridParams,
} from 'firebase/ai';
import {
  HybridInferenceMode,
  HybridInferenceMetadata,
  HybridInferenceSource,
  KairoSuggestedAction,
  KairoActionType,
  OnDeviceCapabilityState,
  EnergyLevel,
  Task,
} from '@saarathi/types';
import { ai, appCheckStatus } from './firebase';

export const DEFAULT_CLOUD_HYBRID_MODEL = 'gemini-3.5-flash-lite';

const ALLOWED_ACTION_TYPES = new Set<KairoActionType>([
  'CREATE_TASK',
  'UPDATE_TASK',
  'COMPLETE_TASK',
  'DELETE_TASK',
  'CREATE_REMINDER',
  'SNOOZE_REMINDER',
  'RESCHEDULE_TASK',
  'START_TASK',
  'START_FOCUS',
  'CREATE_GOAL',
]);

const ALLOWED_CATEGORIES = new Set([
  'General',
  'Coding',
  'Fitness',
  'Study',
  'Work',
  'Personal',
  'Health',
  'Finance',
  'Admin',
  'Academic',
]);

const ALLOWED_ENERGY = new Set<EnergyLevel>(['Low', 'Medium', 'High']);

function mapInferenceMode(mode: HybridInferenceMode): InferenceMode {
  switch (mode) {
    case 'only_on_device':
      return InferenceMode.ONLY_ON_DEVICE;
    case 'prefer_in_cloud':
      return InferenceMode.PREFER_IN_CLOUD;
    case 'only_in_cloud':
      return InferenceMode.ONLY_IN_CLOUD;
    case 'prefer_on_device':
    default:
      return InferenceMode.PREFER_ON_DEVICE;
  }
}

function mapInferenceSource(source?: InferenceSource): HybridInferenceSource {
  if (source === InferenceSource.ON_DEVICE) return 'on_device';
  if (source === InferenceSource.IN_CLOUD) return 'in_cloud';
  return 'unknown';
}

/**
 * Queries Chrome's built-in Prompt API (LanguageModel / window.ai) availability
 * when running in a browser environment. Returns 'unknown' if the API is not exposed.
 */
export async function checkOnDeviceAvailability(): Promise<OnDeviceCapabilityState> {
  if (typeof window === 'undefined') return 'unknown';
  try {
    const win = window as unknown as {
      LanguageModel?: { availability?: () => Promise<string> };
      ai?: { languageModel?: { capabilities?: () => Promise<{ available?: string }> } };
    };

    if (win.LanguageModel?.availability) {
      const status = await win.LanguageModel.availability();
      if (status === 'available' || status === 'readily') return 'available';
      if (status === 'downloadable' || status === 'after-download') return 'downloadable';
      if (status === 'downloading') return 'downloading';
      if (status === 'unavailable' || status === 'no') return 'unavailable';
    }

    if (win.ai?.languageModel?.capabilities) {
      const caps = await win.ai.languageModel.capabilities();
      const avail = caps?.available;
      if (avail === 'readily' || avail === 'available') return 'available';
      if (avail === 'after-download' || avail === 'downloadable') return 'downloadable';
      if (avail === 'no' || avail === 'unavailable') return 'unavailable';
    }
  } catch {
    return 'unknown';
  }
  return 'unknown';
}

/**
 * Triggers on-device Gemini Nano model initialization/download via a direct user gesture.
 * Reports download progress (0-100) if Chrome's Prompt API monitor is available.
 */
export async function initializeOnDeviceModel(
  onProgress?: (progressPct: number) => void
): Promise<{ capability: OnDeviceCapabilityState; message: string }> {
  const capability = await checkOnDeviceAvailability();
  if (typeof window === 'undefined') {
    return { capability, message: 'Not in a browser environment.' };
  }

  try {
    const win = window as unknown as {
      LanguageModel?: {
        create?: (opts?: {
          expectedOutputs?: Array<{ type: string; languages: string[] }>;
          monitor?: (m: { addEventListener: (ev: string, cb: (e: { loaded?: number }) => void) => void }) => void;
        }) => Promise<{ destroy?: () => void }>;
      };
    };

    if (win.LanguageModel?.create) {
      const session = await win.LanguageModel.create({
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
        monitor(m) {
          m.addEventListener('downloadprogress', (e) => {
            if (typeof e.loaded === 'number' && onProgress) {
              onProgress(Math.round(e.loaded * 100));
            }
          });
        },
      });
      session.destroy?.();
      const updated = await checkOnDeviceAvailability();
      return { capability: updated, message: 'On-device model initialized and ready.' };
    }

    // Fallback warm-up via Firebase AI Logic ONLY_ON_DEVICE (requires user gesture)
    const model = createHybridModel('only_on_device');
    await model.generateContent('Reply with OK.');
    const updated = await checkOnDeviceAvailability();
    return { capability: updated, message: 'On-device model verified via Firebase AI Logic.' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to initialize on-device model';
    return { capability: await checkOnDeviceAvailability(), message: msg };
  }
}

function createHybridModel(mode: HybridInferenceMode): GenerativeModel {
  if (!ai) {
    throw new Error('Firebase AI Logic is not initialized.');
  }

  const params: HybridParams = {
    mode: mapInferenceMode(mode),
    onDeviceParams: {
      createOptions: {
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
      },
    },
    inCloudParams: {
      model: DEFAULT_CLOUD_HYBRID_MODEL,
    },
  };

  return getGenerativeModel(ai, params);
}

const isTestEnv =
  typeof process !== 'undefined' &&
  (process.env?.NODE_ENV === 'test' || process.env?.VITEST === 'true');
const INFERENCE_TIMEOUT_MS = isTestEnv ? 1_500 : 120_000;

async function generateWithTimeout(model: GenerativeModel, prompt: string) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      model.generateContent(prompt),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error('Inference request timed out after 120s.')),
          INFERENCE_TIMEOUT_MS
        );
      }),
    ]);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

function extractJsonPayload(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Try extracting fenced JSON block
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    try {
      const parsed = JSON.parse(fenced[1].trim());
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }

  const braceMatch = trimmed.match(/\{[\s\S]*\}/);
  if (braceMatch?.[0]) {
    try {
      const parsed = JSON.parse(braceMatch[0]);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function validateSuggestedActions(rawActions: unknown): KairoSuggestedAction[] {
  if (!Array.isArray(rawActions)) return [];

  const validated: KairoSuggestedAction[] = [];

  for (const item of rawActions) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const actionType = String(raw.actionType || raw.type || '').toUpperCase() as KairoActionType;
    if (!ALLOWED_ACTION_TYPES.has(actionType)) continue;

    const params =
      raw.parameters && typeof raw.parameters === 'object' && !Array.isArray(raw.parameters)
        ? { ...(raw.parameters as Record<string, unknown>) }
        : {};

    // Normalize top-level fields into parameters if model placed them at root
    for (const key of [
      'title',
      'category',
      'energyRequired',
      'estimatedDuration',
      'deadline',
      'taskId',
      'reminderId',
      'snoozeMinutes',
      'scheduledTime',
      'scheduledDate',
      'description',
      'targetDate',
      'status',
    ]) {
      if (raw[key] !== undefined && params[key] === undefined) {
        params[key] = raw[key];
      }
    }

    if (actionType === 'CREATE_TASK') {
      const title = String(params.title || '').trim().slice(0, 200);
      if (!title) continue;
      params.title = title;
      params.category = ALLOWED_CATEGORIES.has(String(params.category))
        ? String(params.category)
        : 'General';
      params.energyRequired = ALLOWED_ENERGY.has(params.energyRequired as EnergyLevel)
        ? params.energyRequired
        : 'Medium';
      const dur = Number(params.estimatedDuration);
      params.estimatedDuration = Number.isFinite(dur) ? Math.max(5, Math.min(720, Math.round(dur))) : 30;
    }

    if (actionType === 'CREATE_GOAL') {
      const title = String(params.title || '').trim().slice(0, 200);
      if (!title) continue;
      params.title = title;
    }

    if (actionType === 'CREATE_REMINDER') {
      const title = String(params.title || '').trim().slice(0, 200);
      if (!title) continue;
      params.title = title;
    }

    const label =
      typeof raw.label === 'string' && raw.label.trim()
        ? raw.label.trim()
        : actionType.replace(/_/g, ' ');

    validated.push({
      actionType,
      taskId: typeof params.taskId === 'string' ? params.taskId : undefined,
      reminderId: typeof params.reminderId === 'string' ? params.reminderId : undefined,
      snoozeMinutes:
        typeof params.snoozeMinutes === 'number' ? params.snoozeMinutes : undefined,
      parameters: params,
      // Enforce confirmation on destructive actions
      requiresConfirmation: actionType === 'DELETE_TASK' ? true : Boolean(raw.requiresConfirmation),
      label,
    });
  }

  return validated;
}

export interface KairoHybridRequestOptions {
  mode?: HybridInferenceMode;
  context?: Record<string, unknown>;
}

export interface KairoHybridResponse {
  reply: string;
  suggestedActions: KairoSuggestedAction[];
  metadata: HybridInferenceMetadata;
}

export async function generateKairoHybridResponse(
  userMessage: string,
  options: KairoHybridRequestOptions = {}
): Promise<KairoHybridResponse> {
  const mode: HybridInferenceMode = options.mode || 'prefer_on_device';
  const start = Date.now();
  const browserCapability = await checkOnDeviceAvailability();

  const contextBlock = options.context
    ? `\nUser workspace context (JSON): ${JSON.stringify(options.context)}`
    : '';

  const prompt = `You are Kairo, Saarathi's adaptive productivity assistant.
Respond concisely and helpfully. Return ONLY valid JSON matching this exact schema:
{
  "reply": "string (helpful response to the user)",
  "actions": [
    {
      "actionType": "CREATE_TASK | UPDATE_TASK | COMPLETE_TASK | DELETE_TASK | CREATE_REMINDER | SNOOZE_REMINDER | CREATE_GOAL | RESCHEDULE_TASK | START_TASK",
      "label": "short button label",
      "parameters": {
        "title": "optional string",
        "category": "General | Coding | Fitness | Study | Work | Personal | Health | Finance | Admin",
        "energyRequired": "Low | Medium | High",
        "estimatedDuration": 30,
        "deadline": "optional string ONLY if user specified one",
        "taskId": "optional existing task id",
        "snoozeMinutes": 15,
        "description": "optional string",
        "targetDate": "optional string"
      }
    }
  ]
}
Rules:
- Never fabricate deadlines or dates if the user did not mention one.
- Only include actions when the user asks to create, update, complete, delete, reschedule, remind, focus, or set a goal.
- Never auto-execute destructive actions; DELETE_TASK always requires confirmation.${contextBlock}

User message: ${userMessage}`;

  const model = createHybridModel(mode);
  const result = await generateWithTimeout(model, prompt);
  const rawText = result.response.text();
  const inferenceSource = mapInferenceSource(result.response.inferenceSource);
  const latencyMs = Date.now() - start;

  const parsed = extractJsonPayload(rawText);
  const reply =
    parsed && typeof parsed.reply === 'string' && parsed.reply.trim()
      ? parsed.reply.trim()
      : rawText.trim() || 'I processed your request.';

  const suggestedActions = parsed ? validateSuggestedActions(parsed.actions) : [];

  return {
    reply,
    suggestedActions,
    metadata: {
      configuredMode: mode,
      inferenceSource,
      modelUsed:
        inferenceSource === 'on_device'
          ? 'gemini-nano (on-device)'
          : DEFAULT_CLOUD_HYBRID_MODEL,
      appCheckInitialized: appCheckStatus.initialized,
      appCheckMode: appCheckStatus.mode,
      browserCapability,
      latencyMs,
      timestamp: new Date().toISOString(),
    },
  };
}

export interface HybridBrainDumpResult {
  tasks: Partial<Task>[];
  rawTranscript: string;
  metadata: HybridInferenceMetadata;
}

export async function extractBrainDumpHybrid(
  transcript: string,
  mode: HybridInferenceMode = 'prefer_on_device'
): Promise<HybridBrainDumpResult> {
  const start = Date.now();
  const browserCapability = await checkOnDeviceAvailability();

  const prompt = `Extract actionable tasks from the following voice brain dump transcript.
Return ONLY valid JSON:
{
  "tasks": [
    {
      "title": "concise action title",
      "category": "General | Coding | Fitness | Study | Work | Personal | Health | Finance | Admin",
      "energyRequired": "Low | Medium | High",
      "priority": "low | medium | high | urgent",
      "estimatedDuration": 30,
      "deadline": "optional string ONLY if explicitly mentioned in transcript",
      "aiSummary": "brief 1-sentence context"
    }
  ]
}
Do not invent deadlines or dates not present in the transcript.

Transcript: ${transcript}`;

  const model = createHybridModel(mode);
  const result = await generateWithTimeout(model, prompt);
  const rawText = result.response.text();
  const inferenceSource = mapInferenceSource(result.response.inferenceSource);
  const latencyMs = Date.now() - start;

  const parsed = extractJsonPayload(rawText);
  const rawTasks = Array.isArray(parsed?.tasks) ? parsed.tasks : [];

  const tasks: Partial<Task>[] = rawTasks
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .map((t) => {
      const title = String(t.title || '').trim().slice(0, 200);
      const category = ALLOWED_CATEGORIES.has(String(t.category))
        ? String(t.category)
        : 'General';
      const energyRequired = ALLOWED_ENERGY.has(t.energyRequired as EnergyLevel)
        ? (t.energyRequired as EnergyLevel)
        : 'Medium';
      const dur = Number(t.estimatedDuration);
      const estimatedDuration = Number.isFinite(dur)
        ? Math.max(5, Math.min(720, Math.round(dur)))
        : 30;
      const deadline =
        typeof t.deadline === 'string' && t.deadline.trim() ? t.deadline.trim() : undefined;

      return {
        title,
        category,
        energyRequired,
        estimatedDuration,
        deadline,
        aiSummary:
          typeof t.aiSummary === 'string' && t.aiSummary.trim()
            ? t.aiSummary.trim()
            : 'Extracted via Firebase AI Logic.',
      };
    })
    .filter((t) => Boolean(t.title));

  if (tasks.length === 0) {
    throw new Error('Structured task extraction returned no valid tasks.');
  }

  return {
    tasks,
    rawTranscript: transcript,
    metadata: {
      configuredMode: mode,
      inferenceSource,
      modelUsed:
        inferenceSource === 'on_device'
          ? 'gemini-nano (on-device)'
          : DEFAULT_CLOUD_HYBRID_MODEL,
      appCheckInitialized: appCheckStatus.initialized,
      appCheckMode: appCheckStatus.mode,
      browserCapability,
      latencyMs,
      timestamp: new Date().toISOString(),
    },
  };
}
