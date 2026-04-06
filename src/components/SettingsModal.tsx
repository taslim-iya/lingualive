import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useStore } from '../store';

interface Props {
  onClose: () => void;
}

export default function SettingsModal({ onClose }: Props) {
  const { settings, updateSettings } = useStore();
  const [local, setLocal] = useState({ ...settings });

  const save = () => {
    updateSettings(local);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="card w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-[#0A2540]">Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* AI Provider */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-[#0A2540] mb-2">AI Provider</label>
          <div className="grid grid-cols-2 gap-3">
            {(['openai', 'claude'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setLocal({ ...local, aiProvider: p })}
                className={`p-3 rounded-lg border-2 text-sm font-semibold transition-all ${
                  local.aiProvider === p
                    ? 'border-[#635BFF] bg-[#EEF4FF] text-[#635BFF]'
                    : 'border-[#E3E8EE] bg-white text-[#0A2540]'
                }`}
              >
                {p === 'openai' ? '🤖 OpenAI' : '🧠 Claude'}
              </button>
            ))}
          </div>
        </div>

        {/* OpenAI */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-[#425466] mb-1">OpenAI API Key</label>
          <input
            type="password"
            className="input-field"
            placeholder="sk-..."
            value={local.openaiKey}
            onChange={(e) => setLocal({ ...local, openaiKey: e.target.value })}
          />
        </div>
        <div className="mb-5">
          <label className="block text-xs font-medium text-[#425466] mb-1">OpenAI Model</label>
          <select
            className="input-field"
            value={local.openaiModel}
            onChange={(e) => setLocal({ ...local, openaiModel: e.target.value })}
          >
            <option value="gpt-4o">gpt-4o</option>
            <option value="gpt-4o-mini">gpt-4o-mini</option>
            <option value="gpt-4-turbo">gpt-4-turbo</option>
          </select>
        </div>

        {/* Claude */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-[#425466] mb-1">Claude API Key</label>
          <input
            type="password"
            className="input-field"
            placeholder="sk-ant-..."
            value={local.claudeKey}
            onChange={(e) => setLocal({ ...local, claudeKey: e.target.value })}
          />
        </div>
        <div className="mb-6">
          <label className="block text-xs font-medium text-[#425466] mb-1">Claude Model</label>
          <select
            className="input-field"
            value={local.claudeModel}
            onChange={(e) => setLocal({ ...local, claudeModel: e.target.value })}
          >
            <option value="claude-opus-4-5">claude-opus-4-5</option>
            <option value="claude-sonnet-4-5">claude-sonnet-4-5</option>
            <option value="claude-haiku-4-5">claude-haiku-4-5</option>
          </select>
        </div>

        {!local.openaiKey && !local.claudeKey && (
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
            ⚠️ No API key set. Add a key to enable AI features.
          </div>
        )}

        <button onClick={save} className="btn-primary w-full">
          Save Settings
        </button>
      </div>
    </div>
  );
}
