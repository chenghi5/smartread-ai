const path = require('path');
const express = require('express');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const API_KEY = process.env.API_KEY || '';
const API_BASE_URL = process.env.API_BASE_URL || 'https://api.openai.com/v1/chat/completions';
const MODEL = process.env.MODEL || 'gpt-4o-mini';

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'will', 'your', 'about', 'into', 'their', 'they', 'them', 'were', 'been', 'being', 'while',
  '一个', '我们', '你们', '他们', '以及', '因为', '所以', '如果', '但是', '然后', '可以', '需要', '进行', '通过', '为了', '对于', '这些', '那些', '起来',
  '没有', '不是', '就是', '一个', '一种', '内容', '文本', '用户', '输入', '输出', '使用', '支持'
]);

function splitSentences(text) {
  return text
    .replace(/\r/g, ' ')
    .split(/(?<=[。！？.!?])\s+|\n+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function summarizeText(text, style = 'general') {
  const sentences = splitSentences(text);
  const stylePrefix = {
    general: '这段内容主要围绕',
    study: '从学习理解角度看，这段内容重点讨论',
    presentation: '如果用于展示，这段内容核心表达的是'
  }[style] || '这段内容主要围绕';

  if (!sentences.length) {
    return `${stylePrefix}输入主题，但当前文本过短，建议补充更多内容。`;
  }

  const selected = [sentences[0], sentences[Math.floor(sentences.length / 2)], sentences[sentences.length - 1]]
    .filter(Boolean)
    .filter((item, index, list) => list.indexOf(item) === index)
    .slice(0, 3);

  return `${stylePrefix}${selected.join(' ')}`;
}

function extractKeyPoints(text, style = 'general') {
  const sentences = splitSentences(text);
  const prefix = {
    general: '重点',
    study: '学习重点',
    presentation: '展示重点'
  }[style] || '重点';

  return sentences.slice(0, 5).map((sentence, index) => `${prefix}${index + 1}：${sentence}`);
}

function extractKeywords(text) {
  const words = (text.match(/[A-Za-z]{4,}|[一-龥]{2,}/g) || [])
    .map((word) => word.toLowerCase())
    .filter((word) => !STOP_WORDS.has(word));

  const counter = new Map();
  for (const word of words) {
    counter.set(word, (counter.get(word) || 0) + 1);
  }

  return [...counter.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word]) => word);
}

function createDemoAnswer(text, question) {
  const sentences = splitSentences(text);
  if (!sentences.length) {
    return '当前原文太短，建议先输入更完整的内容后再提问。';
  }

  const matched = sentences.find((sentence) => {
    const chars = [...new Set(question.replace(/\s+/g, ''))].filter((char) => char.length === 1 && /[A-Za-z一-龥]/.test(char));
    return chars.some((char) => sentence.includes(char));
  });

  return matched
    ? `根据原文内容，和你的问题最相关的信息是：${matched}`
    : `根据原文整体内容，可以先从这句话理解：${sentences[0]}`;
}

function buildDemoPayload(text, style, question = '') {
  return {
    mode: 'demo',
    summary: summarizeText(text, style),
    keyPoints: extractKeyPoints(text, style),
    keywords: extractKeywords(text),
    answer: question ? createDemoAnswer(text, question) : ''
  };
}

async function callModel(messages) {
  const response = await fetch(API_BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.4
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`模型请求失败：${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content || '';
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    mode: API_KEY ? 'api' : 'demo',
    model: MODEL
  });
});

app.post('/api/summarize', async (req, res) => {
  const text = String(req.body?.text || '').trim();
  const style = String(req.body?.style || 'general');

  if (!text) {
    return res.status(400).json({ error: '请输入要处理的文本内容。' });
  }

  if (!API_KEY) {
    return res.json(buildDemoPayload(text, style));
  }

  try {
    const prompt = `请基于下面的原文输出 JSON，字段必须包含 summary、keyPoints、keywords。\n风格：${style}\n原文：\n${text}`;
    const content = await callModel([
      { role: 'system', content: '你是一个阅读总结助手，请只输出合法 JSON。' },
      { role: 'user', content: prompt }
    ]);

    const parsed = JSON.parse(content);
    return res.json({
      mode: 'api',
      summary: parsed.summary || '',
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
      answer: ''
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || '总结失败，请稍后重试。' });
  }
});

app.post('/api/ask', async (req, res) => {
  const text = String(req.body?.text || '').trim();
  const question = String(req.body?.question || '').trim();

  if (!text || !question) {
    return res.status(400).json({ error: '请输入原文和问题。' });
  }

  if (!API_KEY) {
    const demo = buildDemoPayload(text, 'general', question);
    return res.json({ mode: 'demo', answer: demo.answer });
  }

  try {
    const answer = await callModel([
      { role: 'system', content: '你是一个严格基于原文回答问题的助手，不要编造原文没有的信息。' },
      { role: 'user', content: `原文：\n${text}\n\n问题：${question}` }
    ]);

    return res.json({ mode: 'api', answer });
  } catch (error) {
    return res.status(500).json({ error: error.message || '问答失败，请稍后重试。' });
  }
});

app.get(/^(?!\/api\/).*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`SmartRead AI is running at http://localhost:${PORT}`);
});
