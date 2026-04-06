import React, { useState } from 'react';
import { Settings } from 'lucide-react';
import { useStore } from './store';
import Translate from './pages/Translate';
import Interview from './pages/Interview';
import Jarvis from './pages/Jarvis';
import SettingsModal from './components/SettingsModal';

export default function App() {
  const { activeTab, setActiveTab } = useStore();
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F9FC]">
      {/* Gradient bar */}
      <div className="gradient-bar" />

      {/* Header */}
      <header className="bg-white border-b border-[#E3E8EE] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🌐</span>
            <span className="font-bold text-[#0A2540] text-lg tracking-tight">LinguaLive</span>
            <span className="text-xs text-[#425466] ml-1 hidden sm:block">Live Translation & Interview Assistant</span>
          </div>
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-lg hover:bg-gray-100 text-[#425466] hover:text-[#0A2540] transition-colors"
            title="Settings"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Tab switcher */}
      <div className="bg-white border-b border-[#E3E8EE]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex gap-1 py-2">
            {(
              [
                { id: 'translate', label: '🌐 Live Translate' },
                { id: 'interview', label: '🎤 Interview Mode' },
                { id: 'jarvis', label: '🤖 Jarvis' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-5 py-2 rounded-full text-sm font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#635BFF] text-white shadow-md'
                    : 'text-[#425466] hover:bg-gray-100 hover:text-[#0A2540]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab content */}
      <main>
        {activeTab === 'translate' && <Translate />}
        {activeTab === 'interview' && <Interview />}
        {activeTab === 'jarvis' && <Jarvis />}
      </main>

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  );
}
