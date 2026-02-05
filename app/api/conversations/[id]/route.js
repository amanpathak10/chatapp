import { NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import Conversation from '@/models/Conversation';
import User from '@/models/User';
import dbConnect from '@/lib/db';

export async function GET(request, { params }) {
  const { id } = params;

  try {
    const user = await verifyAuth();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();
    // Validate if the conversation exists and user is a participant
    const conversation = await Conversation.findById(id).populate('participants', 'username fullName avatar');

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }
    
    // Filter out any null participants (e.g., deleted users)
    conversation.participants = conversation.participants.filter(p => p);

    // Check if user is part of the conversation
    const isParticipant = conversation.participants.some(p => p._id.toString() === user._id.toString());
    if (!isParticipant) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json(conversation);
  } catch (error) {
    console.error('Error fetching conversation:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
