import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as firebaseAi from 'firebase/ai';
import {
  validateSuggestedActions,
  generateKairoHybridResponse,
  extractBrainDumpHybrid,
} from '@saarathi/api';
import { useKairoStore } from '@saarathi/store';

vi.mock('firebase/ai', async () => {
  const actual = await vi.importActual<typeof import('firebase/ai')>('firebase/ai');
  return {
    ...actual,
    getGenerativeModel: vi.fn(),
  };
});

describe('Firebase AI Logic Hybrid Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useKairoStore.getState().clearHistory();
    useKairoStore.setState({ hybridMode: 'prefer_on_device', executionStatus: 'idle', lastError: null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('validates suggested actions and forces requiresConfirmation on DELETE_TASK', () => {
    const actions = validateSuggestedActions([
      {
        actionType: 'CREATE_TASK',
        label: 'Add CN Assignment',
        parameters: {
          title: 'Finish CN assignment',
          category: 'Study',
          energyRequired: 'High',
          estimatedDuration: 45,
        },
      },
      {
        actionType: 'DELETE_TASK',
        label: 'Delete Task',
        requiresConfirmation: false,
        parameters: { taskId: 'task-99' },
      },
      {
        actionType: 'UNKNOWN_DANGEROUS_OP',
        label: 'Bad Op',
      },
      {
        actionType: 'CREATE_TASK',
        label: 'Empty title should be rejected',
        parameters: { title: '   ' },
      },
    ]);

    expect(actions).toHaveLength(2);
    expect(actions[0].actionType).toBe('CREATE_TASK');
    expect(actions[0].parameters?.title).toBe('Finish CN assignment');
    expect(actions[1].actionType).toBe('DELETE_TASK');
    expect(actions[1].requiresConfirmation).toBe(true);
  });

  it('reports on_device inferenceSource when SDK executes locally', async () => {
    const mockGenerateContent = vi.fn().mockResolvedValue({
      response: {
        text: () =>
          JSON.stringify({
            reply: 'Created a task for your CN assignment.',
            actions: [
              {
                actionType: 'CREATE_TASK',
                label: 'Create CN Task',
                parameters: { title: 'Finish CN assignment', category: 'Study', energyRequired: 'High' },
              },
            ],
          }),
        inferenceSource: firebaseAi.InferenceSource.ON_DEVICE,
      },
    });

    vi.mocked(firebaseAi.getGenerativeModel).mockReturnValue({
      generateContent: mockGenerateContent,
    } as any);

    const res = await generateKairoHybridResponse('Create a task to finish my CN assignment', {
      mode: 'prefer_on_device',
    });

    expect(firebaseAi.getGenerativeModel).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ mode: firebaseAi.InferenceMode.PREFER_ON_DEVICE })
    );
    expect(res.metadata.inferenceSource).toBe('on_device');
    expect(res.suggestedActions).toHaveLength(1);
    expect(res.suggestedActions[0].actionType).toBe('CREATE_TASK');
  });

  it('reports in_cloud inferenceSource when SDK falls back to cloud', async () => {
    const mockGenerateContent = vi.fn().mockResolvedValue({
      response: {
        text: () => JSON.stringify({ reply: 'Here is your 7-day study plan.', actions: [] }),
        inferenceSource: firebaseAi.InferenceSource.IN_CLOUD,
      },
    });

    vi.mocked(firebaseAi.getGenerativeModel).mockReturnValue({
      generateContent: mockGenerateContent,
    } as any);

    await useKairoStore.getState().sendMessage('Analyze my workload for the next 7 days');

    const state = useKairoStore.getState();
    expect(state.executionStatus).toBe('using_cloud');
    expect(state.lastInferenceMeta?.inferenceSource).toBe('in_cloud');
    expect(state.chatHistory[state.chatHistory.length - 1].source).toBe('firebase-ai-cloud');
  });

  it('fails honestly without cloud fallback when only_on_device is unavailable', async () => {
    vi.mocked(firebaseAi.getGenerativeModel).mockReturnValue({
      generateContent: vi.fn().mockRejectedValue(new Error('On-device model not available')),
    } as any);

    useKairoStore.getState().setHybridMode('only_on_device');
    await useKairoStore.getState().sendMessage('Test local only');

    const state = useKairoStore.getState();
    expect(state.executionStatus).toBe('failed');
    expect(state.lastError).toContain('On-device model not available');
    expect(state.chatHistory[state.chatHistory.length - 1].source).toBe('on-device-unavailable');
  });

  it('extracts structured brain dump tasks via Firebase AI Logic', async () => {
    vi.mocked(firebaseAi.getGenerativeModel).mockReturnValue({
      generateContent: vi.fn().mockResolvedValue({
        response: {
          text: () =>
            JSON.stringify({
              tasks: [
                {
                  title: 'Finish compiler design assignment',
                  category: 'Study',
                  energyRequired: 'High',
                  estimatedDuration: 60,
                },
              ],
            }),
          inferenceSource: firebaseAi.InferenceSource.ON_DEVICE,
        },
      }),
    } as any);

    const res = await extractBrainDumpHybrid('I need to finish my compiler design assignment');
    expect(res.tasks).toHaveLength(1);
    expect(res.tasks[0].title).toBe('Finish compiler design assignment');
    expect(res.metadata.inferenceSource).toBe('on_device');
  });

  it('automatically falls back to in_cloud under prefer_on_device when local model is unavailable (Test C)', async () => {
    vi.stubGlobal('window', {
      ...window,
      LanguageModel: { availability: vi.fn().mockResolvedValue('unavailable') },
    });

    vi.mocked(firebaseAi.getGenerativeModel).mockReturnValue({
      generateContent: vi.fn().mockResolvedValue({
        response: {
          text: () =>
            JSON.stringify({
              reply: 'Here is a summary of your pending tasks.',
              actions: [],
            }),
          inferenceSource: firebaseAi.InferenceSource.IN_CLOUD,
        },
      }),
    } as any);

    useKairoStore.getState().setHybridMode('prefer_on_device');
    await useKairoStore.getState().sendMessage('Summarize my pending tasks');

    const state = useKairoStore.getState();
    expect(state.executionStatus).toBe('using_cloud');
    expect(state.lastInferenceMeta?.configuredMode).toBe('prefer_on_device');
    expect(state.lastInferenceMeta?.inferenceSource).toBe('in_cloud');
    expect(state.lastInferenceMeta?.browserCapability).toBe('unavailable');
  });

  it('succeeds offline with only_on_device and fails gracefully with only_in_cloud (Test D)', async () => {
    vi.stubGlobal('navigator', { ...navigator, onLine: false });

    vi.mocked(firebaseAi.getGenerativeModel).mockReturnValue({
      generateContent: vi.fn().mockResolvedValue({
        response: {
          text: () =>
            JSON.stringify({
              reply: 'Extracted two tasks offline.',
              actions: [
                {
                  actionType: 'CREATE_TASK',
                  label: 'Read chapter 4',
                  parameters: { title: 'Read chapter 4', category: 'Study', energyRequired: 'Medium' },
                },
              ],
            }),
          inferenceSource: firebaseAi.InferenceSource.ON_DEVICE,
        },
      }),
    } as any);

    useKairoStore.getState().setHybridMode('only_on_device');
    await useKairoStore.getState().sendMessage('Extract task: Read chapter 4');

    let state = useKairoStore.getState();
    expect(state.executionStatus).toBe('running_on_device');
    expect(state.lastInferenceMeta?.inferenceSource).toBe('on_device');

    useKairoStore.getState().setHybridMode('only_in_cloud');
    await useKairoStore.getState().sendMessage('Analyze my 7-day workload');

    state = useKairoStore.getState();
    expect(state.executionStatus).toBe('offline');
    expect(state.chatHistory[state.chatHistory.length - 1].source).toBe('offline-unavailable');
  });
});
