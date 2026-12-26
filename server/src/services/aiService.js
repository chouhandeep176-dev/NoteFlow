import { getOpenAIClient } from '../config/openai.js';

const QUICK_ACTION_INSTRUCTIONS = {
  'Enlarge Content':
    'Expand and elaborate on the provided study notes with deeper academic explanations, relevant examples, and clear structure.',
  'Expand Content':
    'Expand the provided notes with additional supporting details, examples, and clear explanations while keeping the original meaning.',
  'Make Professional':
    'Rewrite the provided text in a polished, formal, academic tone with clear transitions and precise vocabulary.',
  'Fix Grammar':
    'Fix all grammar, spelling, and punctuation errors while preserving the original meaning and structure.',
  Summarize:
    'Summarize the provided content into concise, high-yield study takeaways and key bullet points.',
  Simplify:
    'Simplify the explanation so it is easy to understand for a student encountering the concept for the first time.',
  'Simplify Explanation':
    'Simplify the explanation so it is easy to understand for a student encountering the concept for the first time.',
  'Convert to Bullet Points':
    'Convert the provided content into a clean, hierarchical bulleted list of key points.',
  'Improve Writing':
    'Improve clarity, flow, and readability while preserving all technical details.',
};

function mapOpenAIError(error) {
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
      'OpenAI API credits are exhausted (0 balance). Please add credits to your OpenAI account or update OPENAI_API_KEY on Render.'
    );
    err.statusCode = 402;
    err.errorCode = 'QUOTA_EXCEEDED';
    err.retryable = false;
    return err;
  }

  if (status === 429) {
    const err = new Error(
      'AI rate limit reached. Please wait a moment and try again.'
    );
    err.statusCode = 429;
    err.errorCode = 'RATE_LIMITED';
    err.retryable = true;
    return err;
  }

  if (status === 401 || status === 403) {
    const err = new Error(
      'AI service authentication failed. Please verify the server OpenAI API key.'
    );
    err.statusCode = 502;
    err.errorCode = 'AI_AUTH_ERROR';
    err.retryable = false;
    return err;
  }

  const err = new Error(
    error?.message || 'AI service is temporarily unavailable. Please try again.'
  );
  err.statusCode = 503;
  err.errorCode = 'AI_UNAVAILABLE';
  err.retryable = true;
  return err;
}

function buildSystemPrompt({ notebookTitle, pageTitle, pageText }) {
  let prompt =
    'You are NoteFlow AI, a helpful, knowledgeable study assistant built into NoteFlow — an AI-powered student notes management workspace. ' +
    'NoteFlow organizes work into Notebooks, multi-page slide-style Note Pages, ready-made & custom Templates, Pinned notebooks, Trash, and Archive. ' +
    'Help students understand concepts, answer questions, draft outlines, quiz themselves, and refine study notes clearly and concisely.';

  if (notebookTitle || pageTitle || pageText) {
    prompt += '\n\nCurrent Workspace Context:';
    if (notebookTitle) prompt += `\n- Notebook: "${notebookTitle}"`;
    if (pageTitle) prompt += `\n- Active Page: "${pageTitle}"`;
    if (pageText) {
      const clipped = pageText.slice(0, 4000);
      prompt += `\n- Active Page Content:\n"""\n${clipped}\n"""`;
    }
  }

  return prompt;
}

export async function generateChatReply({
  history = [],
  userMessage,
  context = {},
}) {
  const openai = getOpenAIClient();
  if (!openai) {
    const err = new Error(
      'OpenAI API key is not configured on the server. Add OPENAI_API_KEY to server/.env.'
    );
    err.statusCode = 503;
    err.errorCode = 'AI_NOT_CONFIGURED';
    err.retryable = false;
    throw err;
  }

  const recentHistory = history.slice(-16).map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: m.content,
  }));

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.6,
      max_tokens: 900,
      messages: [
        { role: 'system', content: buildSystemPrompt(context) },
        ...recentHistory,
        { role: 'user', content: userMessage },
      ],
    });

    const reply = completion.choices[0]?.message?.content?.trim();
    if (!reply) {
      const err = new Error('AI returned an empty response. Please retry.');
      err.statusCode = 502;
      err.retryable = true;
      throw err;
    }

    return reply;
  } catch (error) {
    if (error.statusCode) throw error;
    throw mapOpenAIError(error);
  }
}

export async function runQuickAction({
  action,
  content,
  pageTitle = '',
  notebookTitle = '',
}) {
  const openai = getOpenAIClient();
  if (!openai) {
    const err = new Error(
      'OpenAI API key is not configured on the server. Add OPENAI_API_KEY to server/.env.'
    );
    err.statusCode = 503;
    err.errorCode = 'AI_NOT_CONFIGURED';
    err.retryable = false;
    throw err;
  }

  const instruction =
    QUICK_ACTION_INSTRUCTIONS[action] ||
    `Apply the requested transformation "${action}" to the provided study notes.`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.4,
      max_tokens: 1200,
      messages: [
        {
          role: 'system',
          content:
            'You are NoteFlow AI editor assistant. Return ONLY clean semantic HTML suitable for a TipTap rich-text editor (using <h2>, <h3>, <p>, <ul>, <li>, <strong>, <em>, <code>, <blockquote>). Do NOT wrap output in markdown code fences.',
        },
        {
          role: 'user',
          content: `Notebook: "${notebookTitle}"\nPage: "${pageTitle}"\nAction: ${action}\nInstruction: ${instruction}\n\nContent to transform:\n"""\n${content.slice(0, 6000)}\n"""`,
        },
      ],
    });

    let html = completion.choices[0]?.message?.content?.trim() || '';
    html = html.replace(/^```html\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

    if (!html) {
      const err = new Error('AI returned an empty transformation. Please retry.');
      err.statusCode = 502;
      err.retryable = true;
      throw err;
    }

    return html;
  } catch (error) {
    if (error.statusCode) throw error;
    throw mapOpenAIError(error);
  }
}
