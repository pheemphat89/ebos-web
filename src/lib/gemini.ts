import "server-only";
import { GoogleGenAI } from "@google/genai";

let client: GoogleGenAI | null = null;

/**
 * Lazily constructed — throwing here (rather than at module load) means a
 * missing key only breaks the AI Copilot feature, not the whole app.
 * Free tier via Google AI Studio (aistudio.google.com), no billing needed.
 */
export function getGeminiClient(): GoogleGenAI {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not set. Add it to .env.local to enable the AI Copilot.");
    }
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}
