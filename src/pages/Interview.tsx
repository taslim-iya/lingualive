import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Copy,
  Trash2,
  Download,
  Loader2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Bookmark,
  MessageCircle,
} from 'lucide-react';
import { useStore } from '../store';
import type { QAEntry } from '../store';
import { generateInterviewAnswer } from '../lib/aiService';
import Toast from '../components/Toast';

const LANGUAGE_CODES: Record<string, string> = {
  English: 'en-US',
  'Chinese (Mandarin)': 'zh-CN',
  Japanese: 'ja-JP',
  Korean: 'ko-KR',
  Spanish: 'es-ES',
  French: 'fr-FR',
  German: 'de-DE',
};

const QUESTION_WORDS = ['tell me', 'describe', 'what', 'how', 'why', 'can you', 'give me an example', 'explain', 'walk me through'];

export default function Interview() {
  const { profile, settings, qaHistory, addQA, saveQA, removeQA, clearQAHistory, updateProfile } = useStore();
  const [profileOpen, setProfileOpen] = useState(!profile.name);
  const [localProfile, setLocalProfile] = useState({ ...profile });

  const [interviewerLang, setInterviewerLang] = useState('English');
  const [status, setStatus] = useState<'idle' | 'listening' | 'detected' | 'generating'>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [confirmedQuestion, setConfirmedQuestion] = useState('');
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null);
  const [currentQAId, setCurrentQAId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isListeningRef = useRef(false);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const accumulatedRef = useRef('');

  const hasApiKey = settings.aiProvider === 'openai' ? !!settings.openaiKey : !!settings.claudeKey;
  const hasSpeechAPI = !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  const generateAnswer = useCallback(
    async (question: string) => {
      if (!hasApiKey) {
        setToast({ message: 'Add your AI API key in Settings ⚙️', type: 'info' });
        return;
      }
      setStatus('generating');
      setCurrentAnswer('');
      const qId = Date.now().toString();
      setCurrentQAId(qId);
      try {
        const answer = await generateInterviewAnswer(question, profile, settings);
        setCurrentAnswer(answer);
        setStatus('detected');
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Failed to generate answer';
        setToast({ message: msg, type: 'error' });
        setStatus('listening');
      }
    },
    [hasApiKey, profile, settings]
  );

  const detectAndTrigger = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setConfirmedQuestion(trimmed);
      setStatus('detected');
      generateAnswer(trimmed);
    },
    [generateAnswer]
  );

  const startSilenceTimer = useCallback(
    (text: string) => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        if (text.trim()) {
          detectAndTrigger(text);
        }
      }, 2500);
    },
    [detectAndTrigger]
  );

  const startListening = useCallback(() => {
    if (!hasSpeechAPI) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.lang = LANGUAGE_CODES[interviewerLang] || 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    accumulatedRef.current = '';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += t;
        } else {
          interim += t;
        }
      }

      if (finalText) {
        accumulatedRef.current += ' ' + finalText;
        const accumulated = accumulatedRef.current.trim();
        setLiveTranscript(accumulated);

        if (accumulated.endsWith('?')) {
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          detectAndTrigger(accumulated);
          accumulatedRef.current = '';
        } else {
          startSilenceTimer(accumulated);
        }
      } else if (interim) {
        setLiveTranscript(accumulatedRef.current + ' ' + interim);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error !== 'aborted') {
        setToast({ message: `Mic error: ${event.error}`, type: 'error' });
      }
      isListeningRef.current = false;
    };

    recognition.onend = () => {
      if (isListeningRef.current) {
        recognition.start();
      } else {
        setStatus('idle');
      }
    };

    recognitionRef.current = recognition;
    isListeningRef.current = true;
    recognition.start();
    setStatus('listening');
    setLiveTranscript('');
    accumulatedRef.current = '';
  }, [hasSpeechAPI, interviewerLang, detectAndTrigger, startSilenceTimer]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    recognitionRef.current?.stop();
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    setStatus('idle');
    setLiveTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      isListeningRef.current = false;
      recognitionRef.current?.stop();
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    };
  }, []);

  const saveCurrentQA = () => {
    if (!confirmedQuestion || !currentAnswer) return;
    const entry: QAEntry = {
      id: currentQAId || Date.now().toString(),
      question: confirmedQuestion,
      answer: currentAnswer,
      timestamp: new Date().toLocaleString(),
      saved: true,
    };
    addQA(entry);
    setToast({ message: 'Q&A saved!', type: 'success' });
  };

  const exportQA = () => {
    const lines = qaHistory
      .map((q) => `[${q.timestamp}]\nQ: ${q.question}\n\nA: ${q.answer}\n\n${'─'.repeat(60)}\n`)
      .join('\n');
    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lingualive-interview-qa.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const isLikelyQuestion = (text: string) =>
    QUESTION_WORDS.some((w) => text.toLowerCase().includes(w));

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {!hasApiKey && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
          ⚠️ Add your AI API key in Settings ⚙️ to enable interview answers
        </div>
      )}

      {/* Profile Setup */}
      <div className="card mb-6">
        <button
          onClick={() => setProfileOpen(!profileOpen)}
          className="w-full flex items-center justify-between p-5 text-left"
        >
          <div>
            <h3 className="font-semibold text-[#0A2540]">👤 Your Profile</h3>
            {!profileOpen && profile.name && (
              <p className="text-sm text-[#425466] mt-0.5">
                {profile.name} · {profile.targetRole || 'No target role set'}
              </p>
            )}
          </div>
          {profileOpen ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
        </button>

        {profileOpen && (
          <div className="px-5 pb-5 border-t border-[#E3E8EE]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-xs font-medium text-[#425466] mb-1">Your Name</label>
                <input className="input-field" value={localProfile.name} onChange={(e) => setLocalProfile({ ...localProfile, name: e.target.value })} placeholder="Taslim Ahmed" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#425466] mb-1">Current Role</label>
                <input className="input-field" value={localProfile.currentRole} onChange={(e) => setLocalProfile({ ...localProfile, currentRole: e.target.value })} placeholder="Software Engineer at Google" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#425466] mb-1">Target Role</label>
                <input className="input-field" value={localProfile.targetRole} onChange={(e) => setLocalProfile({ ...localProfile, targetRole: e.target.value })} placeholder="Senior Product Manager" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#425466] mb-1">Industry</label>
                <input className="input-field" value={localProfile.industry} onChange={(e) => setLocalProfile({ ...localProfile, industry: e.target.value })} placeholder="Tech / FinTech" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#425466] mb-1">Years of Experience</label>
                <input className="input-field" value={localProfile.yearsExperience} onChange={(e) => setLocalProfile({ ...localProfile, yearsExperience: e.target.value })} placeholder="5" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#425466] mb-1">Key Skills (comma-separated)</label>
                <input className="input-field" value={localProfile.keySkills} onChange={(e) => setLocalProfile({ ...localProfile, keySkills: e.target.value })} placeholder="React, Python, Product Strategy" />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-[#425466] mb-1">Background / CV Summary</label>
              <textarea
                className="input-field h-24 resize-none"
                value={localProfile.background}
                onChange={(e) => setLocalProfile({ ...localProfile, background: e.target.value })}
                placeholder="Paste your CV or write a brief background summary..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-xs font-medium text-[#425466] mb-2">Answer Style</label>
                <div className="space-y-1.5">
                  {([
                    { v: 'concise', l: 'Concise (2-3 sentences)' },
                    { v: 'detailed', l: 'Detailed (STAR method)' },
                    { v: 'story-based', l: 'Story-based (narrative)' },
                  ] as const).map(({ v, l }) => (
                    <label key={v} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="answerStyle"
                        value={v}
                        checked={localProfile.answerStyle === v}
                        onChange={() => setLocalProfile({ ...localProfile, answerStyle: v })}
                        className="accent-[#635BFF]"
                      />
                      <span className="text-sm text-[#0A2540]">{l}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#425466] mb-2">Answer Tone</label>
                <div className="space-y-1.5">
                  {([
                    { v: 'professional', l: 'Professional' },
                    { v: 'conversational', l: 'Conversational' },
                    { v: 'confident', l: 'Confident & Direct' },
                  ] as const).map(({ v, l }) => (
                    <label key={v} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="answerTone"
                        value={v}
                        checked={localProfile.answerTone === v}
                        onChange={() => setLocalProfile({ ...localProfile, answerTone: v })}
                        className="accent-[#635BFF]"
                      />
                      <span className="text-sm text-[#0A2540]">{l}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                updateProfile(localProfile);
                setProfileOpen(false);
                setToast({ message: 'Profile saved!', type: 'success' });
              }}
              className="btn-primary mt-4"
            >
              Save Profile
            </button>
          </div>
        )}
      </div>

      {/* Live Interview Panel */}
      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-[#0A2540]">🎤 Live Interview</h3>
          <select
            className="input-field w-40"
            value={interviewerLang}
            onChange={(e) => setInterviewerLang(e.target.value)}
          >
            {Object.keys(LANGUAGE_CODES).map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4 mb-6">
          <div className="relative">
            {(status === 'listening') && (
              <div className="absolute inset-0 rounded-full bg-red-400 pulse-ring" />
            )}
            <button
              onClick={status === 'idle' ? startListening : stopListening}
              disabled={!hasSpeechAPI}
              className={`relative z-10 w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-md ${
                status !== 'idle'
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-[#635BFF] hover:bg-[#5248E8] text-white'
              } disabled:opacity-50`}
            >
              {status !== 'idle' ? <MicOff size={22} /> : <Mic size={22} />}
            </button>
          </div>
          <div>
            <p className="text-sm font-medium text-[#0A2540]">
              {status === 'idle' && 'Ready to listen'}
              {status === 'listening' && '🔴 Listening for questions...'}
              {status === 'detected' && '💬 Question detected'}
              {status === 'generating' && '⚡ Generating answer...'}
            </p>
            {status === 'listening' && (
              <p className="text-xs text-[#425466] mt-0.5">Speak naturally — I'll detect when you've been asked a question</p>
            )}
          </div>
        </div>

        {/* Two panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left: Question */}
          <div>
            <h4 className="text-sm font-semibold text-[#425466] mb-2">💬 Question Heard</h4>
            <div className="bg-gray-50 rounded-lg p-4 min-h-[120px]">
              {liveTranscript && (
                <p
                  className={`text-sm mb-2 ${
                    isLikelyQuestion(liveTranscript) ? 'text-[#635BFF]' : 'text-gray-500 italic'
                  }`}
                >
                  {liveTranscript}
                  {isLikelyQuestion(liveTranscript) && (
                    <span className="ml-1 text-xs text-[#635BFF] font-medium">← likely question</span>
                  )}
                </p>
              )}
              {confirmedQuestion && (
                <div className="mt-2 p-3 bg-white rounded-lg border border-[#635BFF]/30">
                  <p className="text-xs font-medium text-[#635BFF] mb-1">Confirmed Question:</p>
                  <p className="text-sm text-[#0A2540]">{confirmedQuestion}</p>
                </div>
              )}
              {!liveTranscript && !confirmedQuestion && (
                <p className="text-sm text-gray-300">Live transcription will appear here...</p>
              )}
            </div>
            {confirmedQuestion && (
              <button
                onClick={() => generateAnswer(confirmedQuestion)}
                disabled={status === 'generating'}
                className="btn-secondary mt-2 text-xs flex items-center gap-1.5"
              >
                <RefreshCw size={12} /> Re-generate Answer
              </button>
            )}
          </div>

          {/* Right: Answer */}
          <div>
            <h4 className="text-sm font-semibold text-[#425466] mb-2">🤖 AI Answer</h4>
            <div className="bg-gray-50 rounded-lg p-4 min-h-[120px]">
              {status === 'generating' && (
                <div className="flex items-center gap-2 text-[#635BFF]">
                  <Loader2 size={16} className="animate-spin" />
                  <span className="text-sm">Generating tailored answer...</span>
                </div>
              )}
              {currentAnswer && (
                <p className="text-sm text-[#0A2540] leading-relaxed whitespace-pre-wrap">{currentAnswer}</p>
              )}
              {!currentAnswer && status !== 'generating' && (
                <p className="text-sm text-gray-300">Your AI-generated answer will appear here...</p>
              )}
            </div>
            {currentAnswer && (
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(currentAnswer);
                    setToast({ message: 'Answer copied!', type: 'success' });
                  }}
                  className="btn-secondary text-xs flex items-center gap-1.5"
                >
                  <Copy size={12} /> Copy
                </button>
                <button
                  onClick={saveCurrentQA}
                  className="btn-primary text-xs flex items-center gap-1.5"
                >
                  <Bookmark size={12} /> Save Q&A
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Q&A History */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-[#0A2540]">📚 Q&A History ({qaHistory.length})</h3>
          <div className="flex gap-2">
            <button onClick={exportQA} className="btn-secondary flex items-center gap-1.5 text-xs">
              <Download size={13} /> Export
            </button>
            <button onClick={clearQAHistory} className="btn-danger flex items-center gap-1.5 text-xs">
              <Trash2 size={13} /> Clear
            </button>
          </div>
        </div>

        {qaHistory.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No saved Q&As yet. Start an interview session!</p>
        ) : (
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {qaHistory.map((entry) => (
              <div key={entry.id} className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <MessageCircle size={14} className="text-[#635BFF] flex-shrink-0 mt-0.5" />
                    <span className="text-xs text-gray-500">{entry.timestamp}</span>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`Q: ${entry.question}\n\nA: ${entry.answer}`);
                        setToast({ message: 'Copied!', type: 'success' });
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <Copy size={13} />
                    </button>
                    <button onClick={() => removeQA(entry.id)} className="text-gray-400 hover:text-red-500">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <p className="text-sm font-medium text-[#0A2540] mb-2">Q: {entry.question}</p>
                <p className="text-sm text-[#425466] leading-relaxed whitespace-pre-wrap">A: {entry.answer}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
