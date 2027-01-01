import "server-only";
import { GoogleGenAI } from "@google/genai";
const gatewayBaseUrl = "https://fde-talent-hunt-geminikeys.onrender.com";
let client: GoogleGenAI | undefined;
export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_FDE_TALENT_HUNT_KEY;
  if (!apiKey) throw new Error("Gemini is not configured. Set GEMINI_FDE_TALENT_HUNT_KEY on the server.");
  client ??= new GoogleGenAI({ apiKey, httpOptions: { baseUrl: gatewayBaseUrl } });
  return client;
}
export const GEMINI_MODEL = "gemini-3.5-flash-lite";
