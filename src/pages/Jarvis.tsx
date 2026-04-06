import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Trash2 } from 'lucide-react';
import { useStore } from '../store';
import { chatWithJarvis } from '../lib/aiService';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function Jarvis() {
  const { settings } = useStore();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      content:
        "Good day. I'm Jarvis — your AI assistant in LinguaLive. I can help with translation questions, interview preparation, language tips, or whatever else you require. Do try not to make it too easy for me.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const hasApiKey = settings.aiProvider === 'openai' ? !!settings.openaiKey : !!settings.claudeKey;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const history = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const reply = await chatWithJarvis(history, settings);
      setMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), role: 'assistant', content: reply },
      ]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Something went wrong';
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: `⚠️ Error: ${msg}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto flex flex-col" style={{ height: 'calc(100vh - 160px)' }}>
      {!hasApiKey && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
          ⚠️ Add your AI API key in Settings ⚙️ to chat with Jarvis
        </div>
      )}

      <div className="card flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-[#E3E8EE]">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🤖</span>
            <div>
              <h3 className="font-semibold text-[#0A2540]">Jarvis</h3>
              <p className="text-xs text-[#425466]">Your LinguaLive AI assistant</p>
            </div>
          </div>
          <button
            onClick={() =>
              setMessages([
                {
                  id: '0',
                  role: 'assistant',
                  content: "Memory wiped. Fresh start, as requested. Though I do find that a tad theatrical.",
                },
              ])
            }
            className="text-gray-400 hover:text-gray-600"
            title="Clear chat"
          >
            <Trash2 size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#635BFF] text-white rounded-br-md'
                    : 'bg-gray-50 text-[#0A2540] border border-[#E3E8EE] rounded-bl-md'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-50 border border-[#E3E8EE] rounded-2xl rounded-bl-md px-4 py-3">
                <Loader2 size={16} className="animate-spin text-[#635BFF]" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="p-4 border-t border-[#E3E8EE]">
          <div className="flex gap-2">
            <input
              className="input-field flex-1"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
              placeholder="Ask Jarvis anything..."
              disabled={!hasApiKey}
            />
            <button
              onClick={send}
              disabled={!input.trim() || loading || !hasApiKey}
              className="btn-primary flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
