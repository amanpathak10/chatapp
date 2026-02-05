import { NextResponse } from 'next/server';
import Conversation from '@/models/Conversation';
import { verifyAuth } from '@/lib/auth';

// In-memory storage for typing indicators (in production, you'd use Redis or similar)
const typingIndicators = new Map(); // Key: conversationId, Value: { userId: timestamp }

export async function GET(request, { params }) {
  const user = await verifyAuth();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    // Verify user is participant
    const conversation = await Conversation.findOne({
      _id: id,
      participants: user._id
    });

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found or access denied' }, { status: 404 });
    }

    // Get typing users for this conversation
    const conversationTyping = typingIndicators.get(id) || {};
    const now = Date.now();
    const TYPING_TIMEOUT = 3000; // 3 seconds timeout
    
    // Filter out expired typing indicators
    const activeTypingUsers = Object.keys(conversationTyping).filter(userId => {
      return now - conversationTyping[userId] < TYPING_TIMEOUT;
    });

    return NextResponse.json({ typingUsers: activeTypingUsers });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  const user = await verifyAuth();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const { userId, isTyping } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    // Verify user is participant
    const conversation = await Conversation.findOne({
      _id: id,
      participants: user._id
    });

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found or access denied' }, { status: 404 });
    }

    // Initialize conversation typing map if it doesn't exist
    if (!typingIndicators.has(id)) {
      typingIndicators.set(id, {});
    }

    const conversationTyping = typingIndicators.get(id);

    if (isTyping) {
      // Add typing indicator
      conversationTyping[userId] = Date.now();
    } else {
      // Remove typing indicator
      delete conversationTyping[userId];
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}