import { getOpenAIClient } from '../config/openai.js';

function textNode(text, marks) {
  const node = { type: 'text', text };
  if (marks?.length) node.marks = marks;
  return node;
}

function heading(level, text) {
  return {
    type: 'heading',
    attrs: { level },
    content: [textNode(text)],
  };
}

function paragraph(text) {
  return {
    type: 'paragraph',
    content: text ? [textNode(text)] : [],
  };
}

function bulletList(items) {
  return {
    type: 'bulletList',
    content: items.map((item) => ({
      type: 'listItem',
      content: [paragraph(item)],
    })),
  };
}

export function getTemplateTipTapDoc(templateId, notebookTitle) {
  switch (templateId) {
    case 'tpl-cornell':
      return {
        type: 'doc',
        content: [
          heading(1, `${notebookTitle} — Cornell Notes`),
          heading(2, 'Cue Questions & Key Terms'),
          bulletList(['Main concept or question 1', 'Key definition or formula']),
          heading(2, 'Detailed Lecture Notes'),
          paragraph('Capture explanations, diagrams, and worked examples here.'),
          heading(2, 'Summary'),
          paragraph('Synthesize the core takeaway in 2–3 sentences after class.'),
        ],
      };
    case 'tpl-exam':
      return {
        type: 'doc',
        content: [
          heading(1, `${notebookTitle} — Exam Study Guide`),
          heading(2, 'Topics Checklist'),
          bulletList(['Core theorem / framework', 'Edge cases & common pitfalls']),
          heading(2, 'Key Formulas & Definitions'),
          paragraph('List essential equations and definitions to memorize.'),
          heading(2, 'Practice Prompts'),
          bulletList(['Practice question 1', 'Practice question 2']),
        ],
      };
    case 'tpl-lab':
      return {
        type: 'doc',
        content: [
          heading(1, `${notebookTitle} — Lab Report`),
          heading(2, 'Objective & Hypothesis'),
          paragraph('State the experimental goal and expected outcome.'),
          heading(2, 'Apparatus & Methodology'),
          bulletList(['Materials used', 'Step-by-step procedure']),
          heading(2, 'Observations & Error Analysis'),
          paragraph('Record measurements, calculations, and sources of error.'),
        ],
      };
    case 'tpl-lecture':
    default:
      return {
        type: 'doc',
        content: [
          heading(1, `${notebookTitle} — Lecture Notes`),
          heading(2, 'Key Concepts'),
          bulletList(['Primary concept 1', 'Primary concept 2']),
          heading(2, 'Examples & Walkthroughs'),
          paragraph('Add class examples and professor notes here.'),
          heading(2, 'Action Items & Questions'),
          bulletList(['Follow-up reading', 'Questions for office hours']),
        ],
      };
  }
}

export async function generateAiTipTapDoc({ notebookTitle, prompt }) {
  const fallbackDoc = {
    type: 'doc',
    content: [
      heading(1, notebookTitle),
      paragraph(`Study topic: ${prompt}`),
      heading(2, 'Core Concepts'),
      bulletList([
        `Overview of ${prompt}`,
        'Key definitions and relationships',
        'Common exam applications',
      ]),
      heading(2, 'Summary & Review Questions'),
      bulletList([
        `What is the main principle behind ${prompt}?`,
        'How does it apply to real-world problems?',
      ]),
    ],
  };

  const openai = getOpenAIClient();
  if (!openai) {
    return fallbackDoc;
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are an academic study assistant. Return a JSON object with { "title": string, "sections": [{ "heading": string, "summary": string, "bullets": string[] }] }.',
        },
        {
          role: 'user',
          content: `Notebook: "${notebookTitle}". Create structured student study notes for: ${prompt}`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || !Array.isArray(parsed.sections) || parsed.sections.length === 0) {
      return fallbackDoc;
    }

    const content = [heading(1, parsed.title || notebookTitle)];
    for (const sec of parsed.sections) {
      if (sec.heading) content.push(heading(2, sec.heading));
      if (sec.summary) content.push(paragraph(sec.summary));
      if (Array.isArray(sec.bullets) && sec.bullets.length > 0) {
        content.push(bulletList(sec.bullets.map(String)));
      }
    }

    return { type: 'doc', content };
  } catch (error) {
    console.warn('[AI Note Generator] Fallback used:', error.message);
    return fallbackDoc;
  }
}
