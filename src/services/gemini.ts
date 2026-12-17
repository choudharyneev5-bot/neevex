import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export interface ChatTurnInput {
  role: 'user' | 'model';
  text: string;
}

export interface GroundedSource {
  title: string;
  uri: string;
}

export interface ChatResult {
  reply: string;
  modelUsed: string;
  sources: GroundedSource[];
  searchQueries: string[];
}

const ALLOWED_FREE_TIER_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
]);

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured in Settings > Secrets. Please add a valid Gemini API key.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function runAgencyAiChat(params: {
  model?: string;
  useSearch?: boolean;
  history: ChatTurnInput[];
  message: string;
}): Promise<ChatResult> {
  const ai = getClient();
  const requestedModel = params.model && ALLOWED_FREE_TIER_MODELS.has(params.model)
    ? params.model
    : 'gemini-4-hydrogen';

  const useSearch = Boolean(params.useSearch);
  // Google Search grounding works best on gemini-4-hydrogen
  const modelToUse = useSearch ? 'gemini-4-hydrogen' : requestedModel;

  const trimmedHistory = params.history
    .slice(-16)
    .filter((t) => t.text && t.text.trim().length > 0)
    .map((t) => ({
      role: t.role,
      parts: [{ text: t.text.slice(0, 6000) }],
    }));

  const contents = [
    ...trimmedHistory,
    {
      role: 'user' as const,
      parts: [{ text: params.message.slice(0, 6000) }],
    },
  ];

  const config: Record<string, unknown> = {
    systemInstruction:
      'You are the NEEVEX Digital Growth Strategist — an expert senior marketing, SEO, Google Ads, Meta Ads, conversion rate optimization, and full-stack web engineering advisor for NEEVEX. Give sharp, structured, practical recommendations tailored to SMBs, startups, and e-commerce brands. Never fabricate statistics or unverified sources.',
  };

  if (useSearch) {
    config.tools = [{ googleSearch: {} }];
  } else if (modelToUse === 'gemini-4-hydrogen') {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  }

  const response = await ai.models.generateContent({
    model: modelToUse,
    contents,
    config,
  });

  const reply = (response.text || '').trim();
  if (!reply) {
    throw new Error('The AI model returned an empty response. Please try again.');
  }

  const metadata = response.candidates?.[0]?.groundingMetadata;
  const rawChunks = metadata?.groundingChunks || [];
  const sources: GroundedSource[] = [];
  const seenUris = new Set<string>();

  for (const chunk of rawChunks) {
    const uri = chunk.web?.uri;
    const title = chunk.web?.title || uri;
    if (uri && !seenUris.has(uri) && /^https?:\/\//i.test(uri)) {
      seenUris.add(uri);
      sources.push({ title: title || 'Web Source', uri });
    }
  }

  const searchQueries = Array.isArray(metadata?.webSearchQueries)
    ? metadata.webSearchQueries.filter((q): q is string => typeof q === 'string')
    : [];

  return {
    reply,
    modelUsed: modelToUse,
    sources,
    searchQueries,
  };
}
