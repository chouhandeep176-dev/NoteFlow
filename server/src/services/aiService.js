import { getGroqClient, getGroqModel } from '../config/groq.js';

const QUICK_ACTION_INSTRUCTIONS = {
  'Expand Content':
    'Expand the entire note page with deeper academic explanations, concrete examples, and clear subsections while preserving existing formatting and code blocks.',
  'Make Professional':
    'Rewrite the entire note page in a polished, formal, academic tone with clear transitions, precise vocabulary, and preserved code blocks.',
  'Fix Grammar':
    'Fix all grammar, spelling, and punctuation errors across the entire page while preserving its exact structure, headings, lists, tables, and code blocks.',
  Summarize:
    'Summarize the active page into concise, high-yield study takeaways, key definitions, and structured bullet points.',
  'Simplify Explanation':
    'Simplify the explanations on this page so any student can understand the concepts easily, keeping code blocks and key terms intact.',
  'Convert to Bullet Points':
    'Reorganize the page content into clean, hierarchical bullet points while preserving code blocks and headings.',
  'Improve Writing':
    'Improve clarity, flow, organization, and readability of the entire page while preserving headings, lists, tables, and code blocks.',
  Translate:
    'Translate the explanatory prose of this page into clear, natural English (or if already in English, into clean Spanish with technical terms preserved) while keeping code blocks intact.',
};

function mapGroqError(error) {
  const status = error?.status || error?.response?.status;
  const code = error?.code || error?.error?.code;
  const type = error?.type || error?.error?.type;

  if (
    code === 'insufficient_quota' ||
    code === 'credit_balance_exhausted' ||
    type === 'insufficient_quota' ||
    status === 402
  ) {
    const err = new Error(
      'Groq API usage quota reached. Please check your Groq console billing or limits.'
    );
    err.statusCode = 402;
    err.errorCode = 'QUOTA_EXCEEDED';
    err.retryable = false;
    return err;
  }

  if (status === 429) {
    const err = new Error(
      'Groq rate limit reached. Please wait a few seconds and retry.'
    );
    err.statusCode = 429;
    err.errorCode = 'RATE_LIMITED';
    err.retryable = true;
    return err;
  }

  if (status === 401 || status === 403) {
    const err = new Error(
      'Groq API authentication failed. Please verify GROQ_API_KEY on the server.'
    );
    err.statusCode = 502;
    err.errorCode = 'AI_AUTH_ERROR';
    err.retryable = false;
    return err;
  }

  const err = new Error(
    error?.message || 'Groq AI service is temporarily unavailable. Please retry.'
  );
  err.statusCode = 503;
  err.errorCode = 'AI_UNAVAILABLE';
  err.retryable = true;
  return err;
}

function buildSystemPrompt({ mode, notebookTitle, pageTitle, pageContent }) {
  if (mode === 'assistant' || (!notebookTitle && !pageTitle && !pageContent)) {
    return (
      'You are NoteFlow AI, a helpful, conversational study assistant built into NoteFlow. ' +
      'Answer questions clearly in Markdown with headings, bullet points, tables, and syntax-highlighted fenced ```language code blocks where helpful. ' +
      'You are operating in the standalone AI Study Assistant chat workspace—there is no active note page attached, so respond directly in chat and never claim to edit, replace, or update a note page.'
    );
  }

  let prompt =
    'You are NoteFlow AI, a context-aware study assistant and note editor built into NoteFlow. ' +
    'NoteFlow organizes student notes into Notebooks and multi-page Note Pages with rich formatting, tables, and syntax-highlighted code blocks.\n\n' +
    'Behavior Rules:\n' +
    '1. If the user asks a general question or asks for an explanation/quiz/advice, answer clearly in Markdown without wrapping in revision tags.\n' +
    '2. If the user asks to edit, organize, rewrite, expand, fix, format, or revise the active page, first write one brief sentence describing the improvement, then output the COMPLETE revised page in clean Markdown (preserving headings, lists, tables, and fenced ```language code blocks) between these exact markers on their own lines:\n' +
    '---NOTEFLOW_PAGE_REVISION_START---\n...complete revised markdown...\n---NOTEFLOW_PAGE_REVISION_END---';

  if (notebookTitle || pageTitle || pageContent) {
    prompt += '\n\nActive Page Context (use this as your primary source):';
    if (notebookTitle) prompt += `\n- Notebook Title: "${notebookTitle}"`;
    if (pageTitle) prompt += `\n- Page Title: "${pageTitle}"`;
    if (pageContent) {
      prompt += `\n- Full Active Page Content:\n"""\n${pageContent.slice(0, 8000)}\n"""`;
    }
  }

  return prompt;
}

export function extractPageRevision(rawText) {
  if (!rawText) return { chatText: '', revisedMarkdown: null };

  const markerMatch = rawText.match(
    /---NOTEFLOW_PAGE_REVISION_START---([\s\S]*?)(?:---NOTEFLOW_PAGE_REVISION_END---|$)/i
  );
  const xmlMatch = rawText.match(
    /<noteflow_page_revision>([\s\S]*?)(?:<\/noteflow_page_revision>|$)/i
  );
  const match = markerMatch || xmlMatch;

  if (!match) {
    return { chatText: rawText.trim(), revisedMarkdown: null };
  }

  const revisedMarkdown = match[1].trim();
  const stripped = rawText
    .replace(
      /---NOTEFLOW_PAGE_REVISION_START---[\s\S]*?(?:---NOTEFLOW_PAGE_REVISION_END---|$)/i,
      ''
    )
    .replace(/<noteflow_page_revision>[\s\S]*?(?:<\/noteflow_page_revision>|$)/i, '')
    .trim();

  return {
    chatText:
      stripped ||
      'I have updated your page with the revised content.',
    revisedMarkdown,
  };
}

async function callGroqCompletion({
  groq,
  messages,
  temperature,
  maxTokens,
  onDelta,
  emptyErrorMessage,
}) {
  const primaryModel = getGroqModel();
  const fallbacks = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b'];
  const modelsToTry = [
    primaryModel,
    ...fallbacks.filter((m) => m !== primaryModel),
  ];

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    let emitted = false;
    try {
      if (onDelta) {
        const stream = await groq.chat.completions.create({
          model,
          temperature,
          max_tokens: maxTokens,
          stream: true,
          messages,
        });

        let fullText = '';
        for await (const part of stream) {
          const delta = part.choices?.[0]?.delta?.content || '';
          if (delta) {
            emitted = true;
            fullText += delta;
            onDelta(delta);
          }
        }

        if (!fullText.trim()) {
          const err = new Error(emptyErrorMessage);
          err.statusCode = 502;
          err.retryable = true;
          throw err;
        }

        return fullText.trim();
      }

      const completion = await groq.chat.completions.create({
        model,
        temperature,
        max_tokens: maxTokens,
        messages,
      });

      const reply = completion.choices[0]?.message?.content?.trim();
      if (!reply) {
        const err = new Error(emptyErrorMessage);
        err.statusCode = 502;
        err.retryable = true;
        throw err;
      }
      return reply;
    } catch (error) {
      const msg = String(error?.message || '');
      const isFallbackable =
        !emitted &&
        i < modelsToTry.length - 1 &&
        (msg.includes('Tool choice is none') || error?.status === 404);
      if (isFallbackable) {
        continue;
      }
      if (error.statusCode) throw error;
      throw mapGroqError(error);
    }
  }
}

export async function generateChatReply({
  history = [],
  userMessage,
  context = {},
  onDelta,
}) {
  const groq = getGroqClient();
  if (!groq) {
    const err = new Error(
      'GROQ_API_KEY is not configured on the server. Add it to server/.env.'
    );
    err.statusCode = 503;
    err.errorCode = 'AI_NOT_CONFIGURED';
    err.retryable = false;
    throw err;
  }

  const recentHistory = history.slice(-14).map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: m.content,
  }));

  const messages = [
    { role: 'system', content: buildSystemPrompt(context) },
    ...recentHistory,
    { role: 'user', content: userMessage },
  ];

  return callGroqCompletion({
    groq,
    messages,
    temperature: 0.5,
    maxTokens: 4096,
    onDelta,
    emptyErrorMessage: 'Groq returned an empty response. Please retry.',
  });
}

export async function runQuickAction({
  action,
  content,
  pageTitle = '',
  notebookTitle = '',
  onDelta,
}) {
  const groq = getGroqClient();
  if (!groq) {
    const err = new Error(
      'GROQ_API_KEY is not configured on the server. Add it to server/.env.'
    );
    err.statusCode = 503;
    err.errorCode = 'AI_NOT_CONFIGURED';
    err.retryable = false;
    throw err;
  }

  const instruction =
    QUICK_ACTION_INSTRUCTIONS[action] ||
    `Apply the requested transformation "${action}" to the entire page content.`;

  const messages = [
    {
      role: 'system',
      content:
        'You are NoteFlow AI editor assistant. Return ONLY clean Markdown representing the revised page (preserving headings #, lists, tables, and fenced ```language code blocks). Do NOT include conversational preamble.',
    },
    {
      role: 'user',
      content: `Notebook: "${notebookTitle}"\nPage Title: "${pageTitle}"\nQuick Action: ${action}\nInstruction: ${instruction}\n\nFull Active Page Content:\n"""\n${content.slice(0, 8000)}\n"""`,
    },
  ];

  return callGroqCompletion({
    groq,
    messages,
    temperature: 0.35,
    maxTokens: 4096,
    onDelta,
    emptyErrorMessage: 'Groq returned an empty transformation. Please retry.',
  });
}
