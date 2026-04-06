import type { AppSettings, UserProfile } from '../store';

export interface AIConfig extends AppSettings {}

export async function callAI(
  messages: { role: string; content: string }[],
  config: AIConfig
): Promise<string> {
  if (config.aiProvider === 'claude') {
    if (!config.claudeKey) throw new Error('No Claude API key configured');
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.claudeKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: config.claudeModel || 'claude-sonnet-4-5',
        max_tokens: 1024,
        messages: messages.map((m) => ({
          role: m.role === 'system' ? 'user' : m.role,
          content: m.content,
        })),
        system: messages.find((m) => m.role === 'system')?.content,
      }),
    });
    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Claude API error: ${err}`);
    }
    const data = await response.json();
    return data.content[0].text;
  } else {
    if (!config.openaiKey) throw new Error('No OpenAI API key configured');
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.openaiKey}`,
      },
      body: JSON.stringify({
        model: config.openaiModel || 'gpt-4o',
        messages,
        max_tokens: 1024,
      }),
    });
    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI API error: ${err}`);
    }
    const data = await response.json();
    return data.choices[0].message.content;
  }
}

export async function translateText(
  text: string,
  from: string,
  to: string,
  config: AIConfig
): Promise<string> {
  const messages = [
    {
      role: 'user',
      content: `Translate the following ${from} text to ${to}. Return ONLY the translation, nothing else.\n\n${text}`,
    },
  ];
  return callAI(messages, config);
}

export async function generateInterviewAnswer(
  question: string,
  profile: UserProfile,
  config: AIConfig
): Promise<string> {
  const systemPrompt = `You are helping ${profile.name || 'a candidate'} prepare answers in a job interview for a ${profile.targetRole || 'new'} position.

Their background:
- Current role: ${profile.currentRole}
- Industry: ${profile.industry}
- Years experience: ${profile.yearsExperience}
- Key skills: ${profile.keySkills}
- Background: ${profile.background}

Answer style: ${profile.answerStyle} (concise = 2-3 sentences, detailed = full STAR method, story-based = narrative)
Tone: ${profile.answerTone}

Provide a strong, tailored answer. Be specific. Use their actual background. Don't be generic.
${profile.answerStyle === 'detailed' ? 'Use the STAR method (Situation, Task, Action, Result).' : ''}`;

  const messages = [
    { role: 'system', content: systemPrompt },
    {
      role: 'user',
      content: `The interviewer just asked: "${question}"\n\nProvide a strong answer.`,
    },
  ];
  return callAI(messages, config);
}

export async function chatWithJarvis(
  messages: { role: string; content: string }[],
  config: AIConfig
): Promise<string> {
  const systemMessage = {
    role: 'system',
    content:
      "You are Jarvis, Taslim's AI assistant in LinguaLive. You can help with translation questions, interview prep advice, language tips, and anything else. Be witty, dry, British butler energy.",
  };
  return callAI([systemMessage, ...messages], config);
}
