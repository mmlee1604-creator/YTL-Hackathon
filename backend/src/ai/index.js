import { createRuleAdapter } from './rule-adapter.js';
import { createLlmAdapter } from './llm-adapter.js';

// True when the OpenAI-compatible LLM (ILMU) is configured; also decides who parses resumes.
export function llmEnabled(config) {
  return ['ilmu', 'openai'].includes(config.ai.provider) && Boolean(config.ai.apiKey);
}
export function createAiAdapter(config) {
  const rule = createRuleAdapter();
  // 'ilmu' is the default LLM provider; 'openai' is kept for any OpenAI-compatible endpoint.
  if (llmEnabled(config)) {
    return createLlmAdapter(config.ai, rule);
  }
  return rule;
}

export { createRuleAdapter };
