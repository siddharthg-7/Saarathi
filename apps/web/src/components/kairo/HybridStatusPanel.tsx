import React, { useState } from 'react';
import { useKairoStore } from '@saarathi/store';
import { HybridInferenceMode } from '@saarathi/types';
import { appCheckStatus } from '@saarathi/api';

interface HybridStatusPanelProps {
  className?: string;
}

export const HybridStatusPanel: React.FC<HybridStatusPanelProps> = ({ className = '' }) => {
  const [showTechDetails, setShowTechDetails] = useState(false);

  const {
    hybridMode,
    executionStatus,
    browserCapability,
    modelDownloadProgress,
    lastInferenceMeta,
    lastError,
    setHybridMode,
    refreshDiagnostics,
    initializeLocalModel,
  } = useKairoStore();

  const statusLabel =
    executionStatus === 'running_on_device'
      ? 'Running on device'
      : executionStatus === 'using_cloud'
      ? 'Using cloud inference'
      : executionStatus === 'checking_availability'
      ? 'Checking inference availability'
      : executionStatus === 'waiting_for_model'
      ? 'Waiting for model initialization'
      : executionStatus === 'offline'
      ? 'Offline'
      : executionStatus === 'failed'
      ? 'Request failed'
      : executionStatus === 'ready'
      ? 'Ready'
      : 'Initializing AI';

  const dotColor =
    executionStatus === 'running_on_device'
      ? 'bg-emerald-500'
      : executionStatus === 'using_cloud'
      ? 'bg-sky-500'
      : executionStatus === 'offline' || executionStatus === 'failed'
      ? 'bg-rose-500'
      : executionStatus === 'checking_availability' ||
        executionStatus === 'waiting_for_model' ||
        executionStatus === 'initializing'
      ? 'bg-amber-500 animate-pulse'
      : 'bg-slate-400';

  return (
    <div className={`text-[11px] ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
          <span className="font-medium text-text truncate">{statusLabel}</span>
          {lastInferenceMeta?.inferenceSource && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surfaceSecondary border border-border text-textSecondary shrink-0">
              {lastInferenceMeta.inferenceSource}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            const next = !showTechDetails;
            setShowTechDetails(next);
            if (next) refreshDiagnostics();
          }}
          className="text-[10px] font-mono px-2 py-0.5 rounded-md border border-border bg-surfaceSecondary hover:bg-primary/10 hover:text-primary text-textSecondary transition-colors shrink-0"
        >
          {showTechDetails ? 'Hide Details' : 'Details'}
        </button>
      </div>

      {showTechDetails && (
        <div className="mt-2 p-2.5 rounded-xl bg-surfaceSecondary border border-border space-y-1.5 text-[10px] font-mono text-textSecondary">
          <div className="flex items-center justify-between gap-2">
            <span>Inference Mode:</span>
            <select
              aria-label="Hybrid Inference Mode"
              value={hybridMode}
              onChange={(e) => setHybridMode(e.target.value as HybridInferenceMode)}
              className="bg-surface border border-border rounded px-1.5 py-0.5 text-[10px] text-text"
            >
              <option value="prefer_on_device">prefer_on_device</option>
              <option value="only_on_device">only_on_device</option>
              <option value="prefer_in_cloud">prefer_in_cloud</option>
              <option value="only_in_cloud">only_in_cloud</option>
            </select>
          </div>
          <div className="flex justify-between">
            <span>Reported Source:</span>
            <span className="text-text">{lastInferenceMeta?.inferenceSource || 'none yet'}</span>
          </div>
          <div className="flex justify-between">
            <span>Model Used:</span>
            <span className="text-text">{lastInferenceMeta?.modelUsed || 'none yet'}</span>
          </div>
          <div className="flex justify-between">
            <span>Browser On-Device API:</span>
            <span className="text-text">{browserCapability}</span>
          </div>
          <div className="flex justify-between">
            <span>App Check:</span>
            <span className="text-text">
              {lastInferenceMeta
                ? `${lastInferenceMeta.appCheckMode} (${lastInferenceMeta.appCheckInitialized ? 'active' : 'not initialized'})`
                : `${appCheckStatus.mode} (${appCheckStatus.initialized ? 'active' : 'not initialized'})`}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Network:</span>
            <span className="text-text">
              {typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'online'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-border">
            <span>Local Model Init:</span>
            <button
              type="button"
              onClick={() => initializeLocalModel()}
              disabled={executionStatus === 'waiting_for_model'}
              className="px-2 py-0.5 rounded bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 disabled:opacity-50 transition-colors"
            >
              {executionStatus === 'waiting_for_model'
                ? modelDownloadProgress !== null
                  ? `Downloading (${modelDownloadProgress}%)`
                  : 'Initializing...'
                : 'Initialize / Download Local Model'}
            </button>
          </div>
          {lastError && (
            <div className="text-rose-500 break-words pt-1 border-t border-border">
              Error: {lastError}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
