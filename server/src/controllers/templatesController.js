import { z } from 'zod';
import { Template } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  BUILTIN_TEMPLATES,
  getTemplateTipTapDoc,
} from '../services/aiNoteGenerator.js';

const createTemplateSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(120),
  category: z.string().trim().min(1).max(40).optional().default('Custom'),
  description: z
    .string()
    .trim()
    .min(2, 'Description must be at least 2 characters')
    .max(400),
  contentText: z.string().trim().optional().default(''),
  content: z
    .object({
      type: z.literal('doc'),
      content: z.array(z.any()).optional(),
    })
    .passthrough()
    .optional(),
});

function textToTipTapDoc(title, contentText) {
  const lines = (contentText || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: title }],
      },
      ...(lines.length > 0
        ? lines.map((line) => ({
            type: 'paragraph',
            content: [{ type: 'text', text: line }],
          }))
        : [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Start writing from this template...' }],
            },
          ]),
    ],
  };
}

export const listTemplates = asyncHandler(async (req, res) => {
  const customTemplates = await Template.find({
    userId: req.user._id,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .lean();

  const builtInWithContent = BUILTIN_TEMPLATES.map((tpl) => ({
    ...tpl,
    _id: tpl.id,
    content: getTemplateTipTapDoc(tpl.id, tpl.title),
  }));

  const customFormatted = customTemplates.map((tpl) => ({
    ...tpl,
    id: tpl._id.toString(),
    isBuiltIn: false,
  }));

  return res.status(200).json({
    success: true,
    templates: [...customFormatted, ...builtInWithContent],
  });
});

export const getTemplateById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const builtIn = BUILTIN_TEMPLATES.find((t) => t.id === id);
  if (builtIn) {
    return res.status(200).json({
      success: true,
      template: {
        ...builtIn,
        _id: builtIn.id,
        content: getTemplateTipTapDoc(builtIn.id, builtIn.title),
      },
    });
  }

  const custom = await Template.findOne({
    _id: id,
    userId: req.user._id,
    isDeleted: false,
  }).lean();

  if (!custom) {
    return res.status(404).json({
      success: false,
      message: 'Template not found.',
    });
  }

  return res.status(200).json({
    success: true,
    template: {
      ...custom,
      id: custom._id.toString(),
      isBuiltIn: false,
    },
  });
});

export const createTemplate = asyncHandler(async (req, res) => {
  const parsed = createTemplateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid template data.',
    });
  }

  const { title, category, description, contentText, content } = parsed.data;
  const docContent = content || textToTipTapDoc(title, contentText);

  const template = await Template.create({
    userId: req.user._id,
    title,
    category,
    description,
    content: docContent,
  });

  return res.status(201).json({
    success: true,
    template: {
      ...template.toObject(),
      id: template._id.toString(),
      isBuiltIn: false,
    },
  });
});

export const deleteTemplate = asyncHandler(async (req, res) => {
  const template = await Template.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, isDeleted: false },
    { $set: { isDeleted: true, deletedAt: new Date() } },
    { new: true }
  );

  if (!template) {
    return res.status(404).json({
      success: false,
      message: 'Custom template not found.',
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Template moved to Trash.',
  });
});
