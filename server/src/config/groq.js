import OpenAI from 'openai';
import { env } from './env.js';

let groqClient = null;

/**
 * Returns a configured Groq client (OpenAI-compatible endpoint) if GROQ_API_KEY is available.
 */
export function getGroqClient() {
  if (!env.GROQ_API_KEY) {
    return null;
  }

  if (!groqClient) {
    groqClient = new OpenAI({
      apiKey: env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }

  return groqClient;
}

export function getGroqModel() {
  return env.GROQ_MODEL || 'llama-3.3-70b-versatile';
}
