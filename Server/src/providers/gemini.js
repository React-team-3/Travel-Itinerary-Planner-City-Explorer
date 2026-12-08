import { AppError } from '../utils/AppError.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export function geminiModel(value) {
  const model = (value?.trim() || DEFAULT_GEMINI_MODEL).replace(/^models\//, '');
  if (!/^gemini-[a-z0-9.-]+$/i.test(model)) {
    throw AppError.unavailable('Invalid Gemini model configuration.', 'AI_MODEL_INVALID');
  }
  return model;
}

function providerError(status) {
  if (status === 401 || status === 403) return AppError.unavailable('Gemini access denied. Check the API key and project permissions.', 'AI_ACCESS_DENIED');
  if (status === 404) return AppError.unavailable('Gemini model is unavailable for this project.', 'AI_MODEL_UNAVAILABLE');
  if (status === 429) return AppError.tooManyRequests('Gemini quota exceeded. Try again later.', 'AI_QUOTA_EXCEEDED');
  return AppError.unavailable('Gemini service unavailable. Try again later.', 'AI_UNAVAILABLE');
}

// Only server-side; never log the key, request body or raw provider errors.
export async function geminiJson(env, { instruction, input, maxOutputTokens = 2048, responseSchema }, fetcher = globalThis.fetch) {
  if (!env.GEMINI_API_KEY?.trim()) throw AppError.unavailable('Gemini is not configured.', 'AI_NOT_CONFIGURED');
  const model = geminiModel(env.GEMINI_MODEL);
  const body = {
    ...(instruction ? { systemInstruction: { parts: [{ text: instruction }] } } : {}),
    contents: [{ role: 'user', parts: [{ text: typeof input === 'string' ? input : JSON.stringify(input) }] }],
    generationConfig: { responseMimeType: 'application/json', maxOutputTokens, ...(responseSchema ? { responseJsonSchema: responseSchema } : {}) },
  };
  let result;
  try {
    result = await fetcher(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY.trim() },
      body: JSON.stringify(body), signal: AbortSignal.timeout(45000), redirect: 'error',
    });
  } catch { throw providerError(503); }
  if (!result.ok) throw providerError(result.status);
  try {
    const payload = await result.json();
    const candidate = payload.candidates?.[0];
    if (!candidate || (candidate.finishReason && candidate.finishReason !== 'STOP')) throw Error();
    const text = candidate.content?.parts?.filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('');
    return JSON.parse(text);
  } catch { throw AppError.unavailable('AI response could not be validated. Please retry.', 'AI_INVALID_RESPONSE'); }
}
