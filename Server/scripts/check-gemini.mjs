import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { geminiJson, geminiModel } from '../src/providers/gemini.js';
try {
  const saved = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8'));
  const env = { ...saved, ...process.env };
  const model = geminiModel(env.GEMINI_MODEL);
  const reply = await geminiJson(env, {
    instruction: 'Return exactly the JSON object {"ok":true}.', input: 'Connectivity check; no personal data.',
    responseSchema: {type:'object',properties:{ok:{type:'boolean'}},required:['ok']}, maxOutputTokens: 1024,
  });
  if (reply?.ok !== true) throw Error('Unexpected response.');
  console.log(`GEMINI OK: ${model} returned valid JSON.`);
} catch (err) {
  // Never print raw errors or credentials.
  console.error(`GEMINI CHECK FAILED: ${err.name === 'AppError' ? `${err.code}: ${err.message}` : 'Check Server/.env and retry.'}`);
  process.exitCode = 1;
}
