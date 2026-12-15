import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { getIO } from '../services/socketService.js';

// Get or Start Conversation
export const startConversation = async (req, res, next) => {
  try {
    const { recipientId } = req.body;
    const userId = req.user._id;

    if (!recipientId) {
      return res.status(400).json({ success: false, message: 'Recipient ID is required' });
    }

    if (recipientId === userId.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot start conversation with yourself' });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ success: false, message: 'Recipient not found' });
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [userId, recipientId] },
    }).populate('participants', 'name email avatar role');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [userId, recipientId],
      });
      conversation = await conversation.populate('participants', 'name email avatar role');
    }

    return res.status(200).json({ success: true, conversation });
  } catch (error) {
    next(error);
  }
};

// Get User's Conversations
export const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate('participants', 'name email avatar role')
      .populate('lastMessage')
      .sort({ lastMessageAt: -1 });

    return res.status(200).json({ success: true, count: conversations.length, conversations });
  } catch (error) {
    next(error);
  }
};

// Get Messages for a Conversation
export const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.some((p) => p.toString() === req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized to view these messages' });
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'name email avatar')
      .sort({ createdAt: 1 });

    // Mark unread messages sent to current user as read
    await Message.updateMany(
      { conversation: conversationId, recipient: req.user._id, isRead: false },
      { isRead: true }
    );

    return res.status(200).json({ success: true, count: messages.length, messages });
  } catch (error) {
    next(error);
  }
};

// Send a Message
export const sendMessage = async (req, res, next) => {
  try {
    const { conversationId, content } = req.body;
    const senderId = req.user._id;

    if (!conversationId || !content?.trim()) {
      return res.status(400).json({ success: false, message: 'Conversation ID and message content are required' });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.some((p) => p.toString() === senderId.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized for this conversation' });
    }

    const recipientId = conversation.participants.find((p) => p.toString() !== senderId.toString());

    const message = await Message.create({
      conversation: conversationId,
      sender: senderId,
      recipient: recipientId,
      content: content.trim(),
    });

    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populatedMessage = await message.populate('sender', 'name email avatar');

    // Emit via Socket.io
    const io = getIO();
    if (io) {
      io.to(conversationId).emit('receive_message', populatedMessage);
    }

    return res.status(201).json({
      success: true,
      message: populatedMessage,
    });
  } catch (error) {
    next(error);
  }
};
