export type ChatProviderKind = "pollinations" | "openrouter" | "gemini" | "offline";

export interface ChatModelOption {
  id: string;
  provider: ChatProviderKind;
  model: string;
  label: string;
  description: string;
  freeTier: boolean;
}

const KEYLESS_FREE_MODELS: ChatModelOption[] = [
  {
    id: "pollinations:openai-fast",
    provider: "pollinations",
    model: "openai-fast",
    label: "Pollinations Fast (Free)",
    description: "Gratis tanpa API key · respons cepat",
    freeTier: true,
  },
  {
    id: "pollinations:openai",
    provider: "pollinations",
    model: "openai",
    label: "GPT-OSS 20B (Free)",
    description: "Gratis via Pollinations · penalaran terstruktur",
    freeTier: true,
  },
];

const OPENROUTER_FREE_MODELS: ChatModelOption[] = [
  {
    id: "openrouter:openrouter/free",
    provider: "openrouter",
    model: "openrouter/free",
    label: "OpenRouter Auto (Free)",
    description: "Router model gratis OpenRouter",
    freeTier: true,
  },
  {
    id: "openrouter:google/gemma-4-31b-it:free",
    provider: "openrouter",
    model: "google/gemma-4-31b-it:free",
    label: "Gemma 4 31B (Free)",
    description: "Google Gemma 4 31B via OpenRouter",
    freeTier: true,
  },
  {
    id: "openrouter:nvidia/nemotron-3-ultra-550b-a55b:free",
    provider: "openrouter",
    model: "nvidia/nemotron-3-ultra-550b-a55b:free",
    label: "Nemotron 3 Ultra (Free)",
    description: "NVIDIA Nemotron 3 Ultra via OpenRouter",
    freeTier: true,
  },
];

const GEMINI_FREE_MODELS: ChatModelOption[] = [
  {
    id: "gemini:gemini-2.0-flash",
    provider: "gemini",
    model: "gemini-2.0-flash",
    label: "Gemini 2.0 Flash (Free)",
    description: "Google Gemini free tier",
    freeTier: true,
  },
];

const OFFLINE_MODEL: ChatModelOption = {
  id: "offline:socratic-ladder",
  provider: "offline",
  model: "socratic-ladder",
  label: "Socratic Ladder (Lokal)",
  description: "Mesin Socratic deterministik tanpa jaringan",
  freeTier: true,
};

/** Returns only models actually runnable under the current server configuration. */
export function getAvailableChatModels(): ChatModelOption[] {
  const models: ChatModelOption[] = [...KEYLESS_FREE_MODELS];
  if (process.env.OPENROUTER_API_KEY) {
    models.push(...OPENROUTER_FREE_MODELS);
  }
  if (process.env.GEMINI_API_KEY) {
    models.push(...GEMINI_FREE_MODELS);
  }
  models.push(OFFLINE_MODEL);
  return models;
}

export function resolveChatModel(requestedId?: string): ChatModelOption {
  const available = getAvailableChatModels();
  if (requestedId) {
    const match = available.find((m) => m.id === requestedId);
    if (match) return match;
  }
  return available[0] ?? OFFLINE_MODEL;
}
