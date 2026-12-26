import { z } from 'zod';
import { AIConversation, AIMessage } from '../models/index.js';
import { getGroqClient, getGroqModel } from '../config/groq.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  extractPageRevision,
  generateChatReply,
  runQuickAction,
} from '../services/aiService.js';

const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(160).optional().default('New AI Chat'),
  noteId: z.string().optional().nullable(),
  notebookId: z.string().optional().nullable(),
});

const sendMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty')
    .max(1700, 'Prompt cannot exceed 1,700 characters.'),
  clientMessageId: z.string().trim().max(100).optional(),
  retryMessageId: z.string().trim().optional(),
  context: z
    .object({
      mode: z.enum(['editor', 'assistant']).optional(),
      notebookTitle: z.string().max(200).optional(),
      pageTitle: z.string().max(200).optional(),
      pageContent: z.string().max(15000).optional(),
      pageText: z.string().max(15000).optional(),
    })
    .optional(),
});

const quickActionSchema = z.object({
  action: z.string().trim().min(1, 'Action is required').max(100),
  content: z
    .string()
    .trim()
    .min(1, 'Add some content to the active page first.')
    .max(15000),
  pageTitle: z.string().trim().max(200).optional().default(''),
  notebookTitle: z.string().trim().max(200).optional().default(''),
});

export const getAiStatus = (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      ready: Boolean(getGroqClient()),
      provider: 'groq',
      model: getGroqModel(),
      userId: req.user._id.toString(),
    },
  });
};

export const listConversations = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.noteId) {
    filter.noteId = req.query.noteId;
  }
  if (req.query.q && String(req.query.q).trim()) {
    const escaped = String(req.query.q)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.title = { $regex: escaped, $options: 'i' };
  }

  const conversations = await AIConversation.find(filter)
    .sort({ lastMessageAt: -1 })
    .limit(50)
    .lean();

  return res.status(200).json({
    success: true,
    conversations,
  });
});

export const createConversation = asyncHandler(async (req, res) => {
  const parsed = createConversationSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid conversation payload.',
    });
  }

  const conversation = await AIConversation.create({
    userId: req.user._id,
    title: parsed.data.title,
    noteId: parsed.data.noteId || null,
    notebookId: parsed.data.notebookId || null,
    lastMessageAt: new Date(),
  });

  return res.status(201).json({
    success: true,
    conversation,
  });
});

export const getConversationMessages = asyncHandler(async (req, res) => {
  const conversation = await AIConversation.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).lean();

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: 'Conversation not found.',
    });
  }

  const messages = await AIMessage.find({
    conversationId: conversation._id,
    userId: req.user._id,
  })
    .sort({ createdAt: 1 })
    .lean();

  return res.status(200).json({
    success: true,
    conversation,
    messages,
  });
});

export const deleteConversation = asyncHandler(async (req, res) => {
  const conversation = await AIConversation.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: 'Conversation not found.',
    });
  }

  await AIMessage.deleteMany({
    conversationId: conversation._id,
    userId: req.user._id,
  });

  return res.status(200).json({
    success: true,
    message: 'Conversation deleted.',
  });
});

async function resolveOrSaveUserMessage({
  conversationId,
  userId,
  content,
  clientMessageId,
  retryMessageId,
}) {
  let userMessage = null;
  if (retryMessageId) {
    userMessage = await AIMessage.findOne({
      _id: retryMessageId,
      conversationId,
      userId,
      role: 'user',
    });
  }
  if (!userMessage && clientMessageId) {
    userMessage = await AIMessage.findOne({
      conversationId,
      userId,
      clientMessageId,
      role: 'user',
    });
  }

  if (!userMessage) {
    userMessage = await AIMessage.create({
      conversationId,
      userId,
      role: 'user',
      content,
      clientMessageId: clientMessageId || null,
    });
  }

  return userMessage;
}

export const sendConversationMessage = asyncHandler(async (req, res) => {
  const parsed = sendMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid message.',
    });
  }

  const conversation = await AIConversation.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: 'Conversation not found.',
    });
  }

  const { content, clientMessageId, retryMessageId, context } = parsed.data;
  const userMessage = await resolveOrSaveUserMessage({
    conversationId: conversation._id,
    userId: req.user._id,
    content,
    clientMessageId,
    retryMessageId,
  });

  const history = await AIMessage.find({
    conversationId: conversation._id,
    userId: req.user._id,
    _id: { $ne: userMessage._id },
  })
    .sort({ createdAt: 1 })
    .lean();

  let rawReply;
  try {
    rawReply = await generateChatReply({
      history,
      userMessage: userMessage.content,
      context: {
        notebookTitle: context?.notebookTitle || '',
        pageTitle: context?.pageTitle || '',
        pageContent: context?.pageContent || context?.pageText || '',
      },
    });
  } catch (aiErr) {
    return res.status(aiErr.statusCode || 503).json({
      success: false,
      message: aiErr.message,
      errorCode: aiErr.errorCode || 'AI_ERROR',
      retryable: aiErr.retryable !== false,
      userMessage,
    });
  }

  const { chatText, revisedMarkdown } = extractPageRevision(rawReply);

  const assistantMessage = await AIMessage.create({
    conversationId: conversation._id,
    userId: req.user._id,
    role: 'assistant',
    content: chatText,
  });

  if (conversation.title === 'New AI Chat' && history.length === 0) {
    conversation.title =
      userMessage.content.length > 52
        ? `${userMessage.content.slice(0, 52)}...`
        : userMessage.content;
  }
  conversation.lastMessageAt = new Date();
  await conversation.save();

  return res.status(201).json({
    success: true,
    conversation,
    userMessage,
    assistantMessage,
    revisedMarkdown,
  });
});

export const streamConversationMessage = asyncHandler(async (req, res) => {
  const parsed = sendMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid message.',
    });
  }

  const conversation = await AIConversation.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: 'Conversation not found.',
    });
  }

  const { content, clientMessageId, retryMessageId, context } = parsed.data;
  const userMessage = await resolveOrSaveUserMessage({
    conversationId: conversation._id,
    userId: req.user._id,
    content,
    clientMessageId,
    retryMessageId,
  });

  const history = await AIMessage.find({
    conversationId: conversation._id,
    userId: req.user._id,
    _id: { $ne: userMessage._id },
  })
    .sort({ createdAt: 1 })
    .lean();

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (payload) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  sendEvent({ type: 'user_saved', userMessage });

  try {
    const rawReply = await generateChatReply({
      history,
      userMessage: userMessage.content,
      context: {
        notebookTitle: context?.notebookTitle || '',
        pageTitle: context?.pageTitle || '',
        pageContent: context?.pageContent || context?.pageText || '',
      },
      onDelta: (delta) => sendEvent({ type: 'chunk', delta }),
    });

    const { chatText, revisedMarkdown } = extractPageRevision(rawReply);

    const assistantMessage = await AIMessage.create({
      conversationId: conversation._id,
      userId: req.user._id,
      role: 'assistant',
      content: chatText,
    });

    if (conversation.title === 'New AI Chat' && history.length === 0) {
      conversation.title =
        userMessage.content.length > 52
          ? `${userMessage.content.slice(0, 52)}...`
          : userMessage.content;
    }
    conversation.lastMessageAt = new Date();
    await conversation.save();

    sendEvent({
      type: 'done',
      conversation,
      userMessage,
      assistantMessage,
      revisedMarkdown,
    });
    res.end();
  } catch (aiErr) {
    sendEvent({
      type: 'error',
      message: aiErr.message,
      errorCode: aiErr.errorCode || 'AI_ERROR',
      retryable: aiErr.retryable !== false,
      userMessage,
    });
    res.end();
  }
});

export const executeQuickAction = asyncHandler(async (req, res) => {
  const parsed = quickActionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid quick action request.',
    });
  }

  try {
    const markdown = await runQuickAction(parsed.data);
    return res.status(200).json({
      success: true,
      action: parsed.data.action,
      markdown,
    });
  } catch (aiErr) {
    return res.status(aiErr.statusCode || 503).json({
      success: false,
      message: aiErr.message,
      errorCode: aiErr.errorCode || 'AI_ERROR',
      retryable: aiErr.retryable !== false,
    });
  }
});

export const streamQuickAction = asyncHandler(async (req, res) => {
  const parsed = quickActionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid quick action request.',
    });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (payload) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const markdown = await runQuickAction({
      ...parsed.data,
      onDelta: (delta) => sendEvent({ type: 'chunk', delta }),
    });

    sendEvent({
      type: 'done',
      action: parsed.data.action,
      markdown,
    });
    res.end();
  } catch (aiErr) {
    sendEvent({
      type: 'error',
      message: aiErr.message,
      errorCode: aiErr.errorCode || 'AI_ERROR',
      retryable: aiErr.retryable !== false,
    });
    res.end();
  }
});
