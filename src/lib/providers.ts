import { createAnthropic } from '@ai-sdk/anthropic'
import { createGateway } from '@ai-sdk/gateway'
import { createOpenAI } from '@ai-sdk/openai'
import type { LanguageModel } from 'ai'

export const PROVIDERS = ['gateway', 'anthropic', 'openai', 'demo'] as const
export type Provider = (typeof PROVIDERS)[number]

export const PROVIDER_LABELS: Record<Provider, string> = {
  gateway: 'Vercel AI Gateway',
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  demo: 'Demo (no key)',
}

export const DEFAULT_MODELS: Record<Provider, string> = {
  gateway: 'anthropic/claude-sonnet-4.5',
  anthropic: 'claude-sonnet-4-5',
  openai: 'gpt-5',
  demo: '',
}

export interface ProviderSettings {
  provider: Provider
  apiKey: string
  model: string
}

/**
 * Build a browser-callable model instance. This app is fully client-side, so
 * every provider is called directly from the browser with the user's own key
 * (stored in localStorage only).
 */
export function makeModel({ provider, apiKey, model }: ProviderSettings): LanguageModel {
  const modelId = model.trim() || DEFAULT_MODELS[provider]
  switch (provider) {
    case 'gateway':
      return createGateway({ apiKey })(modelId)
    case 'anthropic':
      // Anthropic requires an explicit opt-in header for direct browser calls.
      return createAnthropic({
        apiKey,
        headers: { 'anthropic-dangerous-direct-browser-access': 'true' },
      })(modelId)
    case 'openai':
      return createOpenAI({ apiKey })(modelId)
    case 'demo':
      throw new Error('demo provider has no model')
  }
}
