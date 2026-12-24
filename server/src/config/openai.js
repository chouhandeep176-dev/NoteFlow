import OpenAI from 'openai';
import { env } from './env.js';

let openaiClient = null;

/**
 * Returns a configured OpenAI SDK client instance if API key is available.
 */
export function getOpenAIClient() {
  if (!env.OPENAI_API_KEY) {
    return null;
  }

  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: env.OPENAI_API_KEY,
    });
  }

  return openaiClient;
}
