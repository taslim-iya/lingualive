import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Mic, MicOff, Copy, Trash2, Download, Loader2 } from 'lucide-react';
import { useStore } from '../store';
import type { TranslationEntry } from '../store';
import { translateText } from '../lib/aiService';
import Toast from '../components/Toast';

const LANGUAGE_CODES: Record<string, string> = {
  'Chinese (Mandarin)': 'zh-CN',
  'Chinese (Cantonese)': 'zh-HK',
  Japanese: 'ja-JP',
  Korean: 'ko-KR',
  Spanish: 'es-ES',
  French: 'fr-FR',
  German: 'de-DE',
  Arabic: 'ar-SA',
  Hindi: 'hi-IN',
  English: 'en-US',
};

const LANGUAGES = Object.keys(LANGUAGE_CODES);

type Status = 'idle' | 'listening' | 'translating' | 'error';

export default function Translate() {
  const { translations, addTranslation, clearTranslations, settings } = useStore();
  const [sourceLang, setSourceLang] = useState('Chinese (Mandarin)');
  const [targetLang, setTargetLang] = useState('English');
  const [speaker, setSpeaker] = useState<'A' | 'B'>('A');
  const [status, setStatus] = useState<Status>('idle');
  const [interimText, setInterimText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null);
  const [currentTranslation, setCurrentTranslation] = useState('');
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isListeningRef = useRef(false);

  const hasApiKey = settings.aiProvider === 'openai' ? !!settings.openaiKey : !!settings.claudeKey;
  const hasSpeechAPI = !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  const handleTranslate = useCallback(
    async (text: string) => {
      if (!hasApiKey) {
        setToast({ message: 'Add your AI API key in Settings ⚙️ to enable translation', type: 'info' });
        return;
      }
      setStatus('translating');
      try {
        const translated = await translateText(text, sourceLang, targetLang, settings);
        setCurrentTranslation(translated);
        const entry: TranslationEntry = {
          id: Date.now().toString(),
          original: text,
          translated,
          sourceLang,
          targetLang,
          timestamp: new Date().toLocaleTimeString(),
          speaker,
        };
        addTranslation(entry);
        setStatus('listening');
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Translation failed';
        setToast({ message: msg, type: 'error' });
        setStatus('listening');
      }
    },
    [hasApiKey, sourceLang, targetLang, settings, speaker, addTranslation]
  );

  const startListening = useCallback(() => {
    if (!hasSpeechAPI) {
      setErrorMsg('Please use Google Chrome or Microsoft Edge for speech recognition');
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.lang = LANGUAGE_CODES[sourceLang] || 'zh-CN';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcript;
        } else {
          interim += transcript;
        }
      }
      setInterimText(interim);
      if (final) {
        setInterimText('');
        handleTranslate(final);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === 'not-allowed') {
        setErrorMsg('Microphone access denied. Please allow microphone access in your browser settings.');
        setStatus('error');
      } else if (event.error !== 'aborted') {
        setToast({ message: `Speech error: ${event.error}`, type: 'error' });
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
    setErrorMsg('');
  }, [hasSpeechAPI, sourceLang, handleTranslate]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    recognitionRef.current?.stop();
    setStatus('idle');
    setInterimText('');
  }, []);

  useEffect(() => {
    return () => {
      isListeningRef.current = false;
      recognitionRef.current?.stop();
    };
  }, []);

  const exportHistory = () => {
    const lines = translations
      .map(
        (t) =>
          `[${t.timestamp}] Speaker ${t.speaker || 'A'}\nOriginal (${t.sourceLang}): ${t.original}\nTranslated (${t.targetLang}): ${t.translated}\n`
      )
      .join('\n');
    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lingualive-translation-history.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyEntry = (entry: TranslationEntry) => {
    navigator.clipboard.writeText(`${entry.original}\n${entry.translated}`);
    setToast({ message: 'Copied!', type: 'success' });
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {!hasApiKey && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
          ⚠️ Add your AI API key in Settings ⚙️ to enable translation and interview answers
        </div>
      )}
      {!hasSpeechAPI && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          ⚠️ Please use Google Chrome or Microsoft Edge for speech recognition
        </div>
      )}
      {errorMsg && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* Two-panel layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Left: Source */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-[#0A2540]">🎤 Source</h3>
            <div className="flex gap-2">
              <span className="text-xs text-[#425466] self-center">Speaker:</span>
              {(['A', 'B'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeaker(s)}
                  className={`w-8 h-8 rounded-full text-sm font-bold transition-all ${
                    speaker === s ? 'bg-[#635BFF] text-white' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <select
            className="input-field mb-4"
            value={sourceLang}
            onChange={(e) => setSourceLang(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>

          {/* Record button */}
          <div className="flex flex-col items-center justify-center py-6">
            <div className="relative">
              {status === 'listening' && (
                <div className="absolute inset-0 rounded-full bg-red-400 pulse-ring" />
              )}
              <button
                onClick={status === 'listening' ? stopListening : startListening}
                disabled={!hasSpeechAPI}
                className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-lg ${
                  status === 'listening'
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-[#635BFF] hover:bg-[#5248E8] text-white'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {status === 'listening' ? <MicOff size={28} /> : <Mic size={28} />}
              </button>
            </div>

            {status === 'listening' && (
              <div className="mt-4 flex items-end gap-1 h-8">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="waveform-bar w-2 rounded-full bg-red-400"
                    style={{ animationDelay: `${i * 0.1}s` }}
                  />
                ))}
              </div>
            )}

            <p className="mt-3 text-sm text-[#425466]">
              {status === 'idle' && 'Click to start listening'}
              {status === 'listening' && 'Listening...'}
              {status === 'translating' && 'Translating...'}
              {status === 'error' && 'Error — check settings'}
            </p>
          </div>

          {/* Live text */}
          <div className="min-h-[80px] p-3 bg-gray-50 rounded-lg text-sm">
            {interimText && <span className="text-gray-400 italic">{interimText}</span>}
            {!interimText && !translations.length && (
              <span className="text-gray-300">Live transcription will appear here...</span>
            )}
          </div>
        </div>

        {/* Right: Translation */}
        <div className="card p-5">
          <h3 className="font-semibold text-[#0A2540] mb-4">🌐 Translation</h3>

          <select
            className="input-field mb-4"
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>

          <div className="min-h-[160px] p-4 bg-gray-50 rounded-lg">
            {status === 'translating' && (
              <div className="flex items-center gap-2 text-[#635BFF]">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Translating...</span>
              </div>
            )}
            {currentTranslation && status !== 'translating' && (
              <div className="text-base leading-relaxed text-[#0A2540]">
                {currentTranslation}
              </div>
            )}
            {!currentTranslation && status !== 'translating' && (
              <p className="text-gray-300 text-sm">Translation will appear here...</p>
            )}
          </div>
        </div>
      </div>

      {/* History */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-[#0A2540]">📜 Conversation History ({translations.length})</h3>
          <div className="flex gap-2">
            <button onClick={exportHistory} className="btn-secondary flex items-center gap-1.5 text-xs">
              <Download size={13} /> Export
            </button>
            <button onClick={clearTranslations} className="btn-danger flex items-center gap-1.5 text-xs">
              <Trash2 size={13} /> Clear
            </button>
          </div>
        </div>

        {translations.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No translations yet. Start speaking!</p>
        ) : (
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {translations.map((entry) => (
              <div key={entry.id} className="flex gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-gray-500">{entry.timestamp}</span>
                    {entry.speaker && (
                      <span className="text-xs px-1.5 py-0.5 bg-[#635BFF] text-white rounded-full">
                        {entry.speaker}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#0A2540] mb-1">{entry.original}</p>
                  <p className="text-sm text-[#635BFF]">→ {entry.translated}</p>
                </div>
                <button
                  onClick={() => copyEntry(entry)}
                  className="flex-shrink-0 text-gray-400 hover:text-gray-600"
                >
                  <Copy size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  );
}
