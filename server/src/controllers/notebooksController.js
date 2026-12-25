import mongoose from 'mongoose';
import { z } from 'zod';
import { Notebook, Note, NotePage, Template } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createNoteWithInitialPage,
  listUserNotebooksPaginated,
} from '../services/noteService.js';
import {
  generateAiTipTapDoc,
  getTemplateTipTapDoc,
} from '../services/aiNoteGenerator.js';

const createNotebookSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Notebook title must be at least 2 characters')
      .max(120, 'Notebook title must be under 120 characters'),
    description: z
      .string()
      .trim()
      .min(2, 'Description must be at least 2 characters')
      .max(500, 'Description must be under 500 characters'),
    color: z.string().trim().max(30).optional().default('#8BD7D1'),
    mode: z.enum(['blank', 'template', 'ai']).default('blank'),
    noteTitle: z.string().trim().max(200).optional(),
    templateId: z.string().trim().optional(),
    aiPrompt: z.string().trim().max(2000).optional(),
  })
  .refine(
    (data) => data.mode !== 'ai' || (data.aiPrompt && data.aiPrompt.length >= 3),
    {
      message: 'Please enter a topic or prompt for AI note generation.',
      path: ['aiPrompt'],
    }
  );

const updateNotebookSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Notebook title must be at least 2 characters')
    .max(120)
    .optional(),
  description: z
    .string()
    .trim()
    .min(2, 'Description must be at least 2 characters')
    .max(500)
    .optional(),
});

export const listNotebooks = asyncHandler(async (req, res) => {
  const result = await listUserNotebooksPaginated(req.user._id, req.query);
  return res.status(200).json({
    success: true,
    ...result,
  });
});

export const getNotebookById = asyncHandler(async (req, res) => {
  const notebook = await Notebook.findOne({
    _id: req.params.id,
    userId: req.user._id,
    isDeleted: false,
  }).lean();

  if (!notebook) {
    return res.status(404).json({
      success: false,
      message: 'Notebook not found.',
    });
  }

  const notes = await Note.find({
    notebookId: notebook._id,
    userId: req.user._id,
    isDeleted: false,
  })
    .sort({ isPinned: -1, updatedAt: -1 })
    .populate({
      path: 'pages.pageId',
      select: 'pageId pageTitle plainText wordCount pageOrder updatedAt',
    })
    .lean();

  return res.status(200).json({
    success: true,
    notebook,
    notes,
  });
});

export const createNotebook = asyncHandler(async (req, res) => {
  const parsed = createNotebookSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid notebook details.',
    });
  }

  const {
    title,
    description,
    color,
    mode,
    noteTitle,
    templateId,
    aiPrompt,
  } = parsed.data;

  const notebook = await Notebook.create({
    userId: req.user._id,
    title,
    description,
    color,
  });

  let initialContent;
  let resolvedNoteTitle = noteTitle || `${title} — Notes`;
  let resolvedPageTitle = 'Slide 1';

  if (mode === 'template') {
    if (templateId && mongoose.isValidObjectId(templateId)) {
      const customTpl = await Template.findOne({
        _id: templateId,
        userId: req.user._id,
        isDeleted: false,
      }).lean();
      if (customTpl?.content) {
        initialContent = customTpl.content;
        resolvedPageTitle = customTpl.title || 'Template Page';
      }
    }
    if (!initialContent) {
      initialContent = getTemplateTipTapDoc(templateId, title);
      resolvedPageTitle = 'Template Page';
    }
  } else if (mode === 'ai') {
    initialContent = await generateAiTipTapDoc({
      notebookTitle: title,
      prompt: aiPrompt,
    });
    resolvedNoteTitle = noteTitle || `${title} — AI Study Guide`;
    resolvedPageTitle = 'AI Generated Notes';
  }

  const { note, page } = await createNoteWithInitialPage({
    userId: req.user._id,
    notebookId: notebook._id,
    noteTitle: resolvedNoteTitle,
    pageTitle: resolvedPageTitle,
    content: initialContent,
  });

  return res.status(201).json({
    success: true,
    message: 'Notebook created successfully.',
    notebook,
    note,
    page,
  });
});

export const updateNotebook = asyncHandler(async (req, res) => {
  const parsed = updateNotebookSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid notebook update.',
    });
  }

  const notebook = await Notebook.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, isDeleted: false },
    { $set: parsed.data },
    { new: true }
  );

  if (!notebook) {
    return res.status(404).json({
      success: false,
      message: 'Notebook not found.',
    });
  }

  return res.status(200).json({
    success: true,
    notebook,
  });
});

export const softDeleteNotebook = asyncHandler(async (req, res) => {
  if (req.query.permanent === 'true') {
    const deleted = await Notebook.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Notebook not found.' });
    }
    const notes = await Note.find({ notebookId: deleted._id, userId: req.user._id }).select('_id');
    const noteIds = notes.map((n) => n._id);
    await Promise.all([
      NotePage.deleteMany({ noteId: { $in: noteIds }, userId: req.user._id }),
      Note.deleteMany({ notebookId: deleted._id, userId: req.user._id }),
    ]);
    return res.status(200).json({ success: true, message: 'Notebook permanently deleted.' });
  }

  const notebook = await Notebook.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, isDeleted: false },
    { $set: { isDeleted: true, deletedAt: new Date() } },
    { new: true }
  );

  if (!notebook) {
    return res.status(404).json({ success: false, message: 'Notebook not found.' });
  }

  return res.status(200).json({ success: true, notebook });
});

export const restoreNotebook = asyncHandler(async (req, res) => {
  const notebook = await Notebook.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, isDeleted: true },
    { $set: { isDeleted: false, deletedAt: null } },
    { new: true }
  );

  if (!notebook) {
    return res.status(404).json({ success: false, message: 'Notebook not found in Trash.' });
  }

  return res.status(200).json({ success: true, notebook });
});

export const archiveNotebook = asyncHandler(async (req, res) => {
  const notebook = await Notebook.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, isDeleted: false },
    { $set: { isArchived: true, archivedAt: new Date() } },
    { new: true }
  );

  if (!notebook) {
    return res.status(404).json({ success: false, message: 'Notebook not found.' });
  }

  return res.status(200).json({ success: true, notebook });
});

export const togglePinNotebook = asyncHandler(async (req, res) => {
  const notebook = await Notebook.findOne({
    _id: req.params.id,
    userId: req.user._id,
    isDeleted: false,
  });

  if (!notebook) {
    return res.status(404).json({ success: false, message: 'Notebook not found.' });
  }

  notebook.isPinned = !notebook.isPinned;
  await notebook.save();

  return res.status(200).json({ success: true, notebook });
});

export const unarchiveNotebook = asyncHandler(async (req, res) => {
  const notebook = await Notebook.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, isDeleted: false, isArchived: true },
    { $set: { isArchived: false, archivedAt: null } },
    { new: true }
  );

  if (!notebook) {
    return res.status(404).json({ success: false, message: 'Notebook not found in Archive.' });
  }

  return res.status(200).json({ success: true, notebook });
});
