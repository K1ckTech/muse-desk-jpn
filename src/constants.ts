export { EDITORIAL_SWATCHES as ACCENT_PALETTES, SWATCH_LIST as ACCENT_LIST } from './theme/tokens';

export type UrlPresetCategory = 'agent' | 'global' | 'china';

export interface UrlPreset {
  label: string;
  labelEn?: string;
  url: string;
  hint: string;
  category: UrlPresetCategory;
}

export const URL_PRESETS: UrlPreset[] = [
  // Personal Agents / 智能体
  { label: 'Muse AI', labelEn: 'Muse AI', url: 'https://muse.ai', hint: 'muse.ai', category: 'agent' },
  { label: 'MuseAI（中国版）', labelEn: 'MuseAI CN', url: 'https://www.museai.cc', hint: 'museai.cc', category: 'agent' },
  { label: 'Manus', labelEn: 'Manus', url: 'https://manus.im', hint: 'manus.im', category: 'agent' },
  { label: 'Genspark', labelEn: 'Genspark', url: 'https://www.genspark.ai', hint: 'genspark.ai', category: 'agent' },
  { label: 'Coze（扣子）', labelEn: 'Coze CN', url: 'https://www.coze.cn', hint: 'coze.cn', category: 'agent' },
  { label: 'Coze Global', labelEn: 'Coze Global', url: 'https://www.coze.com', hint: 'coze.com', category: 'agent' },
  { label: 'Perplexity', labelEn: 'Perplexity', url: 'https://www.perplexity.ai', hint: 'perplexity.ai', category: 'agent' },
  { label: 'Poe', labelEn: 'Poe', url: 'https://poe.com', hint: 'poe.com', category: 'agent' },

  // Global AI / 海外主流 AI
  { label: 'ChatGPT', labelEn: 'ChatGPT', url: 'https://chatgpt.com', hint: 'chatgpt.com', category: 'global' },
  { label: 'Gemini', labelEn: 'Gemini', url: 'https://gemini.google.com', hint: 'gemini.google.com', category: 'global' },
  { label: 'Google AI Studio', labelEn: 'Google AI Studio', url: 'https://aistudio.google.com', hint: 'aistudio.google.com', category: 'global' },
  { label: 'Claude', labelEn: 'Claude', url: 'https://claude.ai', hint: 'claude.ai', category: 'global' },
  { label: 'Grok', labelEn: 'Grok', url: 'https://grok.com', hint: 'grok.com', category: 'global' },
  { label: 'NotebookLM', labelEn: 'NotebookLM', url: 'https://notebooklm.google.com', hint: 'notebooklm.google.com', category: 'global' },

  // China AI / 国内主流 AI
  { label: 'DeepSeek', labelEn: 'DeepSeek', url: 'https://chat.deepseek.com', hint: 'chat.deepseek.com', category: 'china' },
  { label: 'Doubao（豆包）', labelEn: 'Doubao', url: 'https://www.doubao.com/chat/', hint: 'doubao.com', category: 'china' },
  { label: 'Tongyi Qianwen（通義千問）', labelEn: 'Tongyi Qianwen', url: 'https://tongyi.aliyun.com/qianwen/', hint: 'tongyi.aliyun.com', category: 'china' },
  { label: 'Qwen Chat（グローバル）', labelEn: 'Qwen Chat', url: 'https://chat.qwen.ai', hint: 'chat.qwen.ai', category: 'china' },
  { label: 'Kimi', labelEn: 'Kimi', url: 'https://kimi.moonshot.cn', hint: 'kimi.moonshot.cn', category: 'china' },
  { label: 'Tencent Yuanbao（騰訊元宝）', labelEn: 'Tencent Yuanbao', url: 'https://yuanbao.tencent.com', hint: 'yuanbao.tencent.com', category: 'china' },
  { label: 'Zhipu Qingyan（智譜清言）', labelEn: 'ChatGLM', url: 'https://chatglm.cn', hint: 'chatglm.cn', category: 'china' },
  { label: 'ERNIE Bot（文心一言）', labelEn: 'ERNIE Bot', url: 'https://yiyan.baidu.com', hint: 'yiyan.baidu.com', category: 'china' },
  { label: 'MiniMax Agent', labelEn: 'MiniMax Agent', url: 'https://agent.minimaxi.com', hint: 'agent.minimaxi.com', category: 'china' },
];
