import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface TranslationEntry {
  id: string;
  original: string;
  translated: string;
  sourceLang: string;
  targetLang: string;
  timestamp: string;
  speaker?: 'A' | 'B';
}

export interface QAEntry {
  id: string;
  question: string;
  answer: string;
  timestamp: string;
  saved?: boolean;
}

export interface UserProfile {
  name: string;
  currentRole: string;
  targetRole: string;
  industry: string;
  yearsExperience: string;
  keySkills: string;
  background: string;
  answerStyle: 'concise' | 'detailed' | 'story-based';
  answerTone: 'professional' | 'conversational' | 'confident';
}

export interface AppSettings {
  openaiKey: string;
  claudeKey: string;
  aiProvider: 'openai' | 'claude';
  openaiModel: string;
  claudeModel: string;
}

interface AppStore {
  translations: TranslationEntry[];
  qaHistory: QAEntry[];
  profile: UserProfile;
  settings: AppSettings;
  activeTab: 'translate' | 'interview' | 'jarvis';

  addTranslation: (entry: TranslationEntry) => void;
  clearTranslations: () => void;
  addQA: (entry: QAEntry) => void;
  saveQA: (id: string) => void;
  removeQA: (id: string) => void;
  clearQAHistory: () => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  setActiveTab: (tab: 'translate' | 'interview' | 'jarvis') => void;
}

const defaultProfile: UserProfile = {
  name: '',
  currentRole: '',
  targetRole: '',
  industry: '',
  yearsExperience: '',
  keySkills: '',
  background: '',
  answerStyle: 'detailed',
  answerTone: 'professional',
};

const defaultSettings: AppSettings = {
  openaiKey: '',
  claudeKey: '',
  aiProvider: 'openai',
  openaiModel: 'gpt-4o',
  claudeModel: 'claude-sonnet-4-5',
};

export const useStore = create<AppStore>()(
  persist(
    (set) => ({
      translations: [],
      qaHistory: [],
      profile: defaultProfile,
      settings: defaultSettings,
      activeTab: 'translate',

      addTranslation: (entry) =>
        set((state) => ({ translations: [entry, ...state.translations] })),
      clearTranslations: () => set({ translations: [] }),

      addQA: (entry) =>
        set((state) => ({ qaHistory: [entry, ...state.qaHistory] })),
      saveQA: (id) =>
        set((state) => ({
          qaHistory: state.qaHistory.map((q) =>
            q.id === id ? { ...q, saved: true } : q
          ),
        })),
      removeQA: (id) =>
        set((state) => ({
          qaHistory: state.qaHistory.filter((q) => q.id !== id),
        })),
      clearQAHistory: () => set({ qaHistory: [] }),

      updateProfile: (updates) =>
        set((state) => ({ profile: { ...state.profile, ...updates } })),
      updateSettings: (updates) =>
        set((state) => ({ settings: { ...state.settings, ...updates } })),
      setActiveTab: (tab) => set({ activeTab: tab }),
    }),
    { name: 'lingualive-v1' }
  )
);
