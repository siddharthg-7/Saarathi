import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Bot,
  Clock,
  Bell,
  ShieldCheck,
  Activity,
  CheckCircle2,
  RefreshCw,
  Zap,
  Brain,
  Sliders,
  LogOut,
} from 'lucide-react';
import { UserProfile } from '@saarathi/types';
import { MemoryManagementView } from '../components/memory/MemoryManagementView';

interface SettingsViewProps {
  userProfile: UserProfile;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  onLogout?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ userProfile, onUpdateProfile, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'general' | 'memory' | 'health'>('general');
  const [aiModel, setAiModel] = useState(userProfile.aiModel);
  const [workingStart, setWorkingStart] = useState(userProfile.workingHoursStart);
  const [workingEnd, setWorkingEnd] = useState(userProfile.workingHoursEnd);
  const [autoReschedule, setAutoReschedule] = useState(userProfile.autoRescheduleHighRisk);
  const [notifications, setNotifications] = useState(userProfile.notificationsEnabled);

  // System Health state
  const [healthStatus, setHealthStatus] = useState<any>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const checkGatewayHealth = async () => {
    setCheckingHealth(true);
    try {
      const res = await fetch('/v1/health');
      const data = await res.json();
      setHealthStatus(data);
    } catch (err) {
      setHealthStatus({ status: 'offline', error: 'Failed to reach backend gateway' });
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    checkGatewayHealth();
  }, []);

  const handleSave = () => {
    onUpdateProfile({
      aiModel,
      workingHoursStart: workingStart,
      workingHoursEnd: workingEnd,
      autoRescheduleHighRisk: autoReschedule,
      notificationsEnabled: notifications,
    });
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-200 max-w-4xl mx-auto">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-gray-900/80 border border-white/10 backdrop-blur-md">
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 mb-1">
          <SettingsIcon className="w-4 h-4" />
          <span>Saarathi OS Preferences & Architecture</span>
        </div>
        <h1 className="text-2xl font-extrabold text-white">System Settings</h1>

        {/* Tab switcher */}
        <div className="flex items-center gap-2 mt-4 pt-4 border-t border-white/10">
          <button
            onClick={() => setActiveTab('general')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'general'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-surface-dark text-text-muted hover:text-text-primary'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>General & AI Models</span>
          </button>
          <button
            onClick={() => setActiveTab('memory')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'memory'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                : 'bg-surface-dark text-text-muted hover:text-text-primary'
            }`}
          >
            <Brain className="w-4 h-4" />
            <span>Long-Term Memory</span>
          </button>
          <button
            onClick={() => setActiveTab('health')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'health'
                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                : 'bg-surface-dark text-text-muted hover:text-text-primary'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>System Diagnostics</span>
          </button>
        </div>
      </div>

      {activeTab === 'memory' && (
        <MemoryManagementView />
      )}

      {activeTab === 'general' && (
        <>
          {/* AI Model Orchestration */}
          <div className="p-6 rounded-3xl bg-gray-900/80 border border-white/10 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Bot className="w-4 h-4 text-indigo-400" />
              <span>Kairo AI Assistant Model Selector</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <button
                onClick={() => {
                  setAiModel('gemini-3.6-flash');
                  onUpdateProfile({ aiModel: 'gemini-3.6-flash' });
                }}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  aiModel === 'gemini-3.6-flash'
                    ? 'bg-indigo-600/20 border-indigo-500/50 ring-1 ring-indigo-500/30'
                    : 'bg-gray-950 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="font-bold text-xs text-white mb-1">Gemini 3.6 Flash</div>
                <p className="text-[11px] text-gray-400">
                  Primary server-side LLM for complex schedule synthesis and chat reasoning.
                </p>
                {aiModel === 'gemini-3.6-flash' && (
                  <span className="inline-block mt-2 text-[9px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold">
                    Active
                  </span>
                )}
              </button>

              <button
                onClick={() => {
                  setAiModel('groq-llama-3.3');
                  onUpdateProfile({ aiModel: 'groq-llama-3.3' });
                }}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  aiModel === 'groq-llama-3.3'
                    ? 'bg-indigo-600/20 border-indigo-500/50 ring-1 ring-indigo-500/30'
                    : 'bg-gray-950 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="font-bold text-xs text-white mb-1">Groq Llama 3.3 70B</div>
                <p className="text-[11px] text-gray-400">
                  Ultra-low latency inference for Voice Brain Dump task parsing.
                </p>
                {aiModel === 'groq-llama-3.3' && (
                  <span className="inline-block mt-2 text-[9px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold">
                    Active
                  </span>
                )}
              </button>

              <button
                onClick={() => {
                  setAiModel('hybrid-orchestrator');
                  onUpdateProfile({ aiModel: 'hybrid-orchestrator' });
                }}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  aiModel === 'hybrid-orchestrator'
                    ? 'bg-indigo-600/20 border-indigo-500/50 ring-1 ring-indigo-500/30'
                    : 'bg-gray-950 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="font-bold text-xs text-white mb-1">Hybrid Orchestrator</div>
                <p className="text-[11px] text-gray-400">
                  Smart route queries between Gemini and Groq based on task complexity.
                </p>
                {aiModel === 'hybrid-orchestrator' && (
                  <span className="inline-block mt-2 text-[9px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold">
                    Active
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Working Hours & Auto-Reschedule */}
          <div className="p-6 rounded-3xl bg-gray-900/80 border border-white/10 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Working Hours & Procrastination Automation</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-400 block mb-1">Start of Working Hours</label>
                <input
                  type="time"
                  value={workingStart}
                  onChange={(e) => setWorkingStart(e.target.value)}
                  className="w-full bg-gray-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs text-gray-400 block mb-1">End of Working Hours</label>
                <input
                  type="time"
                  value={workingEnd}
                  onChange={(e) => setWorkingEnd(e.target.value)}
                  className="w-full bg-gray-950 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-white/5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">Auto-Reschedule High Risk Tasks</div>
                  <div className="text-[11px] text-gray-400">
                    Automatically propose optimal rescheduling slots when fatigue or procrastination probability exceeds 75%.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={autoReschedule}
                  onChange={(e) => setAutoReschedule(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-700 text-indigo-600 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white">Smart Proactive Notifications</div>
                  <div className="text-[11px] text-gray-400">
                    Receive context-aware push notifications before predicted low-energy slumps.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notifications}
                  onChange={(e) => setNotifications(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-700 text-indigo-600 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {onLogout ? (
              <button
                onClick={onLogout}
                className="px-4 py-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 font-semibold text-xs rounded-xl border border-rose-500/30 flex items-center gap-1.5 transition-all shadow cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            ) : <div />}

            <button
              onClick={handleSave}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-indigo-500/20 transition-all cursor-pointer"
            >
              Save Preferences
            </button>
          </div>
        </>
      )}

      {activeTab === 'health' && (
        <div className="p-6 rounded-3xl bg-gray-900/80 border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-amber-400" />
              <span>Saarathi Express & FastAPI Gateway Diagnostics</span>
            </h3>

            <button
              onClick={checkGatewayHealth}
              disabled={checkingHealth}
              className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl text-xs flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
              <span>Ping Gateway</span>
            </button>
          </div>

          {healthStatus && (
            <div className="p-4 rounded-2xl bg-gray-950 border border-white/10 space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between text-emerald-400">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> Gateway Status: {healthStatus.status}
                </span>
                <span>{healthStatus.system}</span>
              </div>
              <p className="text-gray-400">
                AI Connected: {healthStatus.aiConnected ? 'TRUE' : 'FALSE (Local Engine Active)'}
              </p>
              <p className="text-gray-500 text-[10px]">Timestamp: {healthStatus.timestamp}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
