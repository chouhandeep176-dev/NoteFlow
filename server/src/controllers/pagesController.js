import mongoose from 'mongoose';
import { z } from 'zod';
import { Notebook, Note, NotePage } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { addPageToNote, autosavePage } from '../services/noteService.js';

const createPageSchema = z.object({
  noteId: z.string().min(1, 'noteId is required'),
  pageTitle: z.string().trim().min(1).max(200).optional(),
});

const updatePageSchema = z.object({
  pageTitle: z.string().trim().min(1).max(200).optional(),
  content: z
    .object({
      type: z.literal('doc'),
      content: z.array(z.any()).optional(),
    })
    .passthrough()
    .optional(),
  createVersion: z.boolean().optional().default(false),
});

export const listPages = asyncHandler(async (req, res) => {
  const pages = await NotePage.find({ userId: req.user._id })
    .sort({ updatedAt: -1 })
    .limit(50)
    .lean();

  return res.status(200).json({
    success: true,
    data: pages,
  });
});

export const createPage = asyncHandler(async (req, res) => {
  const parsed = createPageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid page details.',
    });
  }

  const existingNote = await Note.findOne({
    _id: parsed.data.noteId,
    userId: req.user._id,
    isDeleted: false,
  }).select('pages');

  if (!existingNote) {
    return res.status(404).json({
      success: false,
      message: 'Note not found or access denied.',
    });
  }

  const defaultTitle = `Slide ${existingNote.pages.length + 1}`;
  const { note, page } = await addPageToNote({
    userId: req.user._id,
    noteObjectId: existingNote._id,
    pageTitle: parsed.data.pageTitle || defaultTitle,
  });

  return res.status(201).json({
    success: true,
    page,
    note,
  });
});

export const getPageById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.isValidObjectId(id)
    ? { _id: id, userId: req.user._id }
    : { pageId: id, userId: req.user._id };

  const page = await NotePage.findOne(query).lean();
  if (!page) {
    return res.status(404).json({
      success: false,
      message: 'Page not found.',
    });
  }

  const [note, siblingPages] = await Promise.all([
    Note.findOne({ _id: page.noteId, userId: req.user._id }).lean(),
    NotePage.find({ noteId: page.noteId, userId: req.user._id })
      .sort({ pageOrder: 1 })
      .select('pageId pageTitle plainText pageOrder wordCount updatedAt')
      .lean(),
  ]);

  const notebook = note
    ? await Notebook.findOne({ _id: note.notebookId, userId: req.user._id }).lean()
    : null;

  return res.status(200).json({
    success: true,
    page,
    note,
    notebook,
    pages: siblingPages,
  });
});

export const updatePage = asyncHandler(async (req, res) => {
  const parsed = updatePageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid page update.',
    });
  }

  const { id } = req.params;
  const existing = await NotePage.findOne(
    mongoose.isValidObjectId(id)
      ? { _id: id, userId: req.user._id }
      : { pageId: id, userId: req.user._id }
  ).select('_id');

  if (!existing) {
    return res.status(404).json({
      success: false,
      message: 'Page not found.',
    });
  }

  const { page, version } = await autosavePage({
    userId: req.user._id,
    pageObjectId: existing._id,
    ...parsed.data,
  });

  return res.status(200).json({
    success: true,
    page,
    version,
  });
});
