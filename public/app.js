const sourceText = document.querySelector('#sourceText');
const questionText = document.querySelector('#questionText');
const styleSelect = document.querySelector('#style');
const summarizeBtn = document.querySelector('#summarizeBtn');
const askBtn = document.querySelector('#askBtn');
const modeHint = document.querySelector('#modeHint');
const resultMode = document.querySelector('#resultMode');
const summaryResult = document.querySelector('#summaryResult');
const keywordsResult = document.querySelector('#keywordsResult');
const keyPointsResult = document.querySelector('#keyPointsResult');
const answerResult = document.querySelector('#answerResult');

async function requestJSON(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || '请求失败，请稍后重试。');
  }

  return data;
}

function setLoadingState(type, loading) {
  if (type === 'summary') {
    summarizeBtn.disabled = loading;
    summarizeBtn.textContent = loading ? '生成中...' : '生成摘要';
  }

  if (type === 'ask') {
    askBtn.disabled = loading;
    askBtn.textContent = loading ? '回答中...' : '开始提问';
  }
}

function renderKeywords(keywords = []) {
  if (!keywords.length) {
    keywordsResult.innerHTML = '<span class="rounded-full border border-white/10 bg-slate-900 px-3 py-1 text-xs text-slate-400">暂无关键词</span>';
    return;
  }

  keywordsResult.innerHTML = keywords
    .map((keyword) => `<span class="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-100">${keyword}</span>`)
    .join('');
}

function renderKeyPoints(points = []) {
  if (!points.length) {
    keyPointsResult.innerHTML = '<li class="rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-slate-400">暂无要点</li>';
    return;
  }

  keyPointsResult.innerHTML = points
    .map((point) => `<li class="rounded-2xl border border-white/10 bg-slate-950/60 p-4">${point}</li>`)
    .join('');
}

async function loadHealth() {
  try {
    const data = await requestJSON('/api/health');
    modeHint.textContent = data.mode === 'api'
      ? `当前为 API 模式，模型：${data.model}`
      : '当前为 Demo 模式，无需 API key 也可直接演示';
  } catch (error) {
    modeHint.textContent = '模式检测失败，请确认服务是否正常启动。';
  }
}

async function handleSummarize() {
  const text = sourceText.value.trim();
  const style = styleSelect.value;

  if (!text) {
    summaryResult.textContent = '请先输入要总结的文本内容。';
    return;
  }

  setLoadingState('summary', true);
  summaryResult.textContent = '正在生成摘要，请稍候...';
  resultMode.textContent = '处理中';

  try {
    const data = await requestJSON('/api/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, style })
    });

    resultMode.textContent = data.mode === 'api' ? 'API 模式' : 'Demo 模式';
    summaryResult.textContent = data.summary || '暂无摘要';
    renderKeyPoints(data.keyPoints || []);
    renderKeywords(data.keywords || []);
    if (!answerResult.textContent || answerResult.textContent.includes('提问后')) {
      answerResult.textContent = '你可以继续在右侧输入问题，基于原文获取回答。';
      answerResult.classList.remove('text-slate-400');
      answerResult.classList.add('text-slate-300');
    }
  } catch (error) {
    summaryResult.textContent = error.message;
    renderKeyPoints([]);
    renderKeywords([]);
    resultMode.textContent = '失败';
  } finally {
    setLoadingState('summary', false);
  }
}

async function handleAsk() {
  const text = sourceText.value.trim();
  const question = questionText.value.trim();

  if (!text) {
    answerResult.textContent = '请先输入原文，再进行提问。';
    return;
  }

  if (!question) {
    answerResult.textContent = '请输入你的问题。';
    return;
  }

  setLoadingState('ask', true);
  answerResult.textContent = '正在整理回答，请稍候...';

  try {
    const data = await requestJSON('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, question })
    });

    answerResult.textContent = data.answer || '暂无回答';
    answerResult.classList.remove('text-slate-400');
    answerResult.classList.add('text-slate-300');
  } catch (error) {
    answerResult.textContent = error.message;
  } finally {
    setLoadingState('ask', false);
  }
}

summarizeBtn.addEventListener('click', handleSummarize);
askBtn.addEventListener('click', handleAsk);

loadHealth();
