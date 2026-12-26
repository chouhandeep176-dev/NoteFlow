import { z } from 'zod';
import { AIConversation, AIMessage } from '../models/index.js';
import { getOpenAIClient } from '../config/openai.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateChatReply, runQuickAction } from '../services/aiService.js';

const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(160).optional().default('New AI Chat'),
  noteId: z.string().optional().nullable(),
  notebookId: z.string().optional().nullable(),
});

const sendMessageSchema = z.object({
  content: z.string().trim().min(1, 'Message cannot be empty').max(6000),
  clientMessageId: z.string().trim().max(100).optional(),
  retryMessageId: z.string().trim().optional(),
  context: z
    .object({
      notebookTitle: z.string().max(200).optional(),
      pageTitle: z.string().max(200).optional(),
      pageText: z.string().max(8000).optional(),
    })
    .optional(),
});

const quickActionSchema = z.object({
  action: z.string().trim().min(1, 'Action is required').max(100),
  content: z.string().trim().min(1, 'Select some text or add content to the page first.').max(10000),
  pageTitle: z.string().trim().max(200).optional().default(''),
  notebookTitle: z.string().trim().max(200).optional().default(''),
});

export const getAiStatus = (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      ready: Boolean(getOpenAIClient()),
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

  // Prevent duplicate user messages on retry
  let userMessage = null;
  if (retryMessageId) {
    userMessage = await AIMessage.findOne({
      _id: retryMessageId,
      conversationId: conversation._id,
      userId: req.user._id,
      role: 'user',
    });
  }
  if (!userMessage && clientMessageId) {
    userMessage = await AIMessage.findOne({
      conversationId: conversation._id,
      userId: req.user._id,
      clientMessageId,
      role: 'user',
    });
  }

  if (!userMessage) {
    userMessage = await AIMessage.create({
      conversationId: conversation._id,
      userId: req.user._id,
      role: 'user',
      content,
      clientMessageId: clientMessageId || null,
    });
  }

  // Fetch prior history excluding the current user message
  const history = await AIMessage.find({
    conversationId: conversation._id,
    userId: req.user._id,
    _id: { $ne: userMessage._id },
  })
    .sort({ createdAt: 1 })
    .lean();

  let assistantText;
  try {
    assistantText = await generateChatReply({
      history,
      userMessage: userMessage.content,
      context: context || {},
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

  const assistantMessage = await AIMessage.create({
    conversationId: conversation._id,
    userId: req.user._id,
    role: 'assistant',
    content: assistantText,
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
  });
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
    const html = await runQuickAction(parsed.data);
    return res.status(200).json({
      success: true,
      action: parsed.data.action,
      html,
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
