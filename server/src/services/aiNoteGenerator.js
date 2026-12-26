import { getGroqClient, getGroqModel } from '../config/groq.js';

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

export const BUILTIN_TEMPLATES = [
  {
    id: 'tpl-lecture',
    title: 'Lecture Notes',
    category: 'Academic',
    description: 'Structured sections for key concepts, examples, questions, and post-lecture summary.',
    isBuiltIn: true,
  },
  {
    id: 'tpl-cornell',
    title: 'Cornell Method',
    category: 'Study System',
    description: 'Cue column for recall questions, main notes area, and bottom synthesis block.',
    isBuiltIn: true,
  },
  {
    id: 'tpl-exam',
    title: 'Exam Study Guide',
    category: 'Revision',
    description: 'Topic checklist, core formulas, practice prompts, and weak-spot tracker.',
    isBuiltIn: true,
  },
  {
    id: 'tpl-lab',
    title: 'Lab Report',
    category: 'STEM',
    description: 'Hypothesis, apparatus, methodology, observations, and error analysis.',
    isBuiltIn: true,
  },
  {
    id: 'tpl-project',
    title: 'Project & Assignment Plan',
    category: 'Project',
    description: 'Milestones, deliverables, research links, and team task breakdown.',
    isBuiltIn: true,
  },
  {
    id: 'tpl-reading',
    title: 'Research Paper Summary',
    category: 'Academic',
    description: 'Citation, thesis, methodology, key findings, and critical reflections.',
    isBuiltIn: true,
  },
];

export function getTemplateTipTapDoc(templateId, notebookTitle = 'Untitled') {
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
    case 'tpl-project':
      return {
        type: 'doc',
        content: [
          heading(1, `${notebookTitle} — Project Plan`),
          heading(2, 'Project Overview & Goals'),
          paragraph('Define the problem statement, scope, and deadline.'),
          heading(2, 'Milestones & Deliverables'),
          bulletList(['Phase 1: Research & Outline', 'Phase 2: Implementation', 'Phase 3: Final Review']),
          heading(2, 'Resources & References'),
          bulletList(['Reference link 1', 'Reference link 2']),
        ],
      };
    case 'tpl-reading':
      return {
        type: 'doc',
        content: [
          heading(1, `${notebookTitle} — Research Paper Summary`),
          heading(2, 'Citation & Core Thesis'),
          paragraph('Authors, year, and the central research question.'),
          heading(2, 'Methodology & Key Findings'),
          bulletList(['Dataset / experimental setup', 'Primary result 1', 'Primary result 2']),
          heading(2, 'Limitations & Critique'),
          paragraph('Note assumptions, open questions, and connections to coursework.'),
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

  const groq = getGroqClient();
  if (!groq) {
    return fallbackDoc;
  }

  try {
    const completion = await groq.chat.completions.create({
      model: getGroqModel(),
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
