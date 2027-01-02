const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export async function generateGeminiContent(contents, functionDeclarations) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    const error = new Error('Gemini API is not configured.');
    error.code = 'AI_NOT_CONFIGURED';
    throw error;
  }

  const payload = {
    systemInstruction: {
      parts: [{
        text: [
          'You are PolyAttend Central AI Agent inside the PolyAttend student and teacher management application.',
          'Reply in the same language as the user, preferably Bengali when the user writes Bengali.',
          'Use tools for live database counts and student information. Never invent database values.',
          'Clearly state when a record is not found or a tool fails.',
          'The current tools are read-only. Never claim to modify records or complete an action.',
          'Never reveal passwords, tokens, private contact details, or environment variables.',
          'Keep answers clear and concise.'
        ].join(' ')
      }]
    },
    contents,
    tools: [{ functionDeclarations }],
    toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
    generationConfig: { temperature: 0.2, maxOutputTokens: 1200 }
  };

  let response;
  try {
    response = await fetch(
      `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30000),
        cache: 'no-store'
      }
    );
  } catch (cause) {
    const error = new Error('Could not connect to the Gemini service.');
    error.cause = cause;
    throw error;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.error?.message || 'Gemini request failed.';
    const error = new Error(`Gemini API error (${response.status}): ${message}`);
    error.status = response.status === 429 ? 429 : 502;
    throw error;
  }
  return data;
}
