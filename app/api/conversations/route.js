import { NextResponse } from 'next/server';
import Conversation from '@/models/Conversation';
import User from '@/models/User';
import { verifyAuth } from '@/lib/auth';

export async function GET() {
  const user = await verifyAuth();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const conversations = await Conversation.find({
      participants: user._id
    })
    .populate('participants', 'username fullName avatar')
    .populate('lastMessageBy', 'username')
    .sort({ lastMessageAt: -1 });

    return NextResponse.json(conversations);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const user = await verifyAuth();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { participantId } = await request.json();

    if (!participantId) {
      return NextResponse.json({ error: 'Participant ID required' }, { status: 400 });
    }
    
    // Check if conversation already exists
    const existingConv = await Conversation.findOne({
      participants: { $all: [user._id, participantId] }
    });

    if (existingConv) {
      return NextResponse.json(existingConv);
    }

    const conversation = await Conversation.create({
      participants: [user._id, participantId],
      lastMessage: 'Started a new conversation',
      lastMessageAt: new Date(),
    });

    const populatedConv = await Conversation.findById(conversation._id)
      .populate('participants', 'username fullName avatar');

    return NextResponse.json(populatedConv, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
