import { Notebook, Note, NotePage, NoteVersion } from '../models/index.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

/**
 * Recursively extract plain text from a TipTap JSON document.
 */
export function extractTipTapPlainText(node) {
  if (!node || typeof node !== 'object') return '';
  if (typeof node.text === 'string') return node.text;
  if (!Array.isArray(node.content)) return '';
  return node.content.map(extractTipTapPlainText).filter(Boolean).join(' ').trim();
}

export function countWords(text) {
  const trimmed = (text || '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * Create a new Note along with its first NotePage, keeping page references and counts synced.
 */
export async function createNoteWithInitialPage({
  userId,
  notebookId,
  noteTitle = 'Untitled Note',
  pageTitle = 'Page 1',
  content,
  tags = [],
}) {
  const notebook = await Notebook.findOne({ _id: notebookId, userId, isDeleted: false });
  if (!notebook) {
    const err = new Error('Notebook not found or access denied.');
    err.statusCode = 404;
    throw err;
  }

  const note = await Note.create({
    userId,
    notebookId: notebook._id,
    noteTitle,
    tags,
    pages: [],
    notePagesCount: 0,
  });

  const plainText = extractTipTapPlainText(content);
  if (plainText.length > 10000) {
    const err = new Error('Page content cannot exceed 10,000 characters.');
    err.statusCode = 400;
    throw err;
  }
  const page = await NotePage.create({
    noteId: note._id,
    userId,
    pageTitle,
    ...(content ? { content } : {}),
    plainText,
    wordCount: countWords(plainText),
    pageOrder: 0,
  });

  note.pages.push({ pageId: page._id, order: 0 });
  await note.save();

  return { note, page };
}

/**
 * Append a new NotePage to an existing user-owned Note.
 */
export async function addPageToNote({ userId, noteObjectId, pageTitle = 'Untitled Page', content }) {
  const note = await Note.findOne({ _id: noteObjectId, userId, isDeleted: false });
  if (!note) {
    const err = new Error('Note not found or access denied.');
    err.statusCode = 404;
    throw err;
  }

  const nextOrder = note.pages.length;
  const plainText = extractTipTapPlainText(content);
  if (plainText.length > 10000) {
    const err = new Error('Page content cannot exceed 10,000 characters.');
    err.statusCode = 400;
    throw err;
  }
  const page = await NotePage.create({
    noteId: note._id,
    userId,
    pageTitle,
    ...(content ? { content } : {}),
    plainText,
    wordCount: countWords(plainText),
    pageOrder: nextOrder,
  });

  note.pages.push({ pageId: page._id, order: nextOrder });
  note.lastAutosavedAt = new Date();
  await note.save();

  return { note, page };
}

/**
 * Reorder pages inside a Note and sync NotePage.pageOrder fields.
 */
export async function reorderNotePages({ userId, noteObjectId, orderedPageIds }) {
  const note = await Note.findOne({ _id: noteObjectId, userId });
  if (!note) {
    const err = new Error('Note not found or access denied.');
    err.statusCode = 404;
    throw err;
  }

  const existingIds = new Set(note.pages.map((p) => p.pageId.toString()));
  if (
    orderedPageIds.length !== existingIds.size ||
    orderedPageIds.some((id) => !existingIds.has(id.toString()))
  ) {
    const err = new Error('Ordered page IDs must match the note pages.');
    err.statusCode = 400;
    throw err;
  }

  note.pages = orderedPageIds.map((id, idx) => ({
    pageId: id,
    order: idx,
  }));
  await note.save();

  await Promise.all(
    orderedPageIds.map((id, idx) =>
      NotePage.updateOne({ _id: id, noteId: note._id, userId }, { $set: { pageOrder: idx } })
    )
  );

  return note;
}

/**
 * Autosave TipTap JSON content for a NotePage and optionally create a NoteVersion snapshot.
 */
export async function autosavePage({
  userId,
  pageObjectId,
  pageTitle,
  content,
  createVersion = false,
  source = 'autosave',
  changeSummary = 'Autosave snapshot',
}) {
  const page = await NotePage.findOne({ _id: pageObjectId, userId });
  if (!page) {
    const err = new Error('NotePage not found or access denied.');
    err.statusCode = 404;
    throw err;
  }

  const now = new Date();
  if (pageTitle !== undefined) page.pageTitle = pageTitle;
  if (content !== undefined) {
    const nextPlainText = extractTipTapPlainText(content);
    if (nextPlainText.length > 10000) {
      const err = new Error('Page content cannot exceed 10,000 characters.');
      err.statusCode = 400;
      throw err;
    }
    page.content = content;
    page.plainText = nextPlainText;
    page.wordCount = countWords(nextPlainText);
  }
  page.lastAutosavedAt = now;
  await page.save();

  await Note.updateOne(
    { _id: page.noteId, userId },
    { $set: { lastAutosavedAt: now } }
  );

  let version = null;
  if (createVersion) {
    const latest = await NoteVersion.findOne({ pageId: page._id })
      .sort({ versionNumber: -1 })
      .select('versionNumber')
      .lean();
    const nextVersionNumber = (latest?.versionNumber || 0) + 1;

    version = await NoteVersion.create({
      pageId: page._id,
      noteId: page.noteId,
      userId,
      versionNumber: nextVersionNumber,
      pageTitle: page.pageTitle,
      content: page.content,
      changeSummary,
      source,
    });
  }

  return { page, version };
}

export async function softDeleteNote({ userId, noteObjectId }) {
  return Note.findOneAndUpdate(
    { _id: noteObjectId, userId, isDeleted: false },
    { $set: { isDeleted: true, deletedAt: new Date(), isPinned: false } },
    { new: true }
  );
}

export async function restoreNote({ userId, noteObjectId }) {
  return Note.findOneAndUpdate(
    { _id: noteObjectId, userId, isDeleted: true },
    { $set: { isDeleted: false, deletedAt: null } },
    { new: true }
  );
}

export async function archiveNote({ userId, noteObjectId }) {
  return Note.findOneAndUpdate(
    { _id: noteObjectId, userId, isDeleted: false },
    { $set: { isArchived: true, archivedAt: new Date() } },
    { new: true }
  );
}

export async function unarchiveNote({ userId, noteObjectId }) {
  return Note.findOneAndUpdate(
    { _id: noteObjectId, userId, isDeleted: false },
    { $set: { isArchived: false, archivedAt: null } },
    { new: true }
  );
}

export async function listUserNotebooksPaginated(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {
    userId,
    isDeleted: query.isDeleted === 'true',
    isArchived: query.isArchived === 'true',
  };

  const [items, total] = await Promise.all([
    Notebook.find(filter)
      .sort({ isPinned: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notebook.countDocuments(filter),
  ]);

  const notebookIds = items.map((nb) => nb._id);
  const notes = notebookIds.length
    ? await Note.find({
        notebookId: { $in: notebookIds },
        userId,
        isDeleted: false,
      })
        .sort({ isPinned: -1, updatedAt: -1 })
        .populate({
          path: 'pages.pageId',
          select: 'pageTitle pageOrder',
        })
        .select('notebookId pages')
        .lean()
    : [];

  const firstPageByNotebook = new Map();
  const pagesByNotebook = new Map();
  for (const n of notes) {
    const key = n.notebookId.toString();
    const extracted = (n.pages || [])
      .map((ref) => ref.pageId)
      .filter(Boolean)
      .map((pg) => ({
        _id: pg._id.toString(),
        pageTitle: pg.pageTitle,
        pageOrder: pg.pageOrder,
      }));

    if (!pagesByNotebook.has(key)) {
      pagesByNotebook.set(key, extracted);
    } else {
      pagesByNotebook.get(key).push(...extracted);
    }

    if (!firstPageByNotebook.has(key) && extracted.length > 0) {
      firstPageByNotebook.set(key, extracted[0]._id);
    }
  }

  const enrichedItems = items.map((nb) => {
    const key = nb._id.toString();
    return {
      ...nb,
      firstPageId: firstPageByNotebook.get(key) || null,
      pages: pagesByNotebook.get(key) || [],
    };
  });

  return { items: enrichedItems, pagination: buildPaginationMeta({ page, limit, total }) };
}

export async function listUserNotesPaginated(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {
    userId,
    isDeleted: query.isDeleted === 'true',
    isArchived: query.isArchived === 'true',
  };
  if (query.notebookId) filter.notebookId = query.notebookId;

  const [items, total] = await Promise.all([
    Note.find(filter)
      .sort({ isPinned: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Note.countDocuments(filter),
  ]);

  return { items, pagination: buildPaginationMeta({ page, limit, total }) };
}
