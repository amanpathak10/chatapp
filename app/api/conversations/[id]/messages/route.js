import { NextResponse } from 'next/server';
import Message from '@/models/Message';
import Conversation from '@/models/Conversation';
import { verifyAuth } from '@/lib/auth';

export async function GET(request, { params }) {
  const user = await verifyAuth();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search');

  try {
    // Verify user is participant
    const conversation = await Conversation.findOne({
      _id: id,
      participants: user._id
    });

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found or access denied' }, { status: 404 });
    }

    let messages;
    if (search) {
      // Search for messages containing the search term
      messages = await Message.find({
        conversationId: id,
        $or: [
          { content: { $regex: search, $options: 'i' } },
          { fileName: { $regex: search, $options: 'i' } }
        ]
      })
      .sort({ createdAt: -1 }) // Sort by newest first for search results
      .populate('sender', 'username fullName avatar');
    } else {
      messages = await Message.find({ conversationId: id })
        .sort({ createdAt: 1 })
        .populate('sender', 'username fullName avatar');
    }

    return NextResponse.json(messages);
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
    const contentType = request.headers.get('content-type');

    let messageData;
    if (contentType && contentType.includes('multipart/form-data')) {
      // Handle media upload
      const formData = await request.formData();
      const content = formData.get('content') || '';
      const messageType = formData.get('messageType') || 'text';
      const mediaUrl = formData.get('mediaUrl');
      const fileName = formData.get('fileName');
      const fileSize = formData.get('fileSize');

      messageData = {
        conversationId: id,
        sender: user._id,
        content: content || undefined,
        messageType,
        mediaUrl,
        fileName,
        fileSize: fileSize ? parseInt(fileSize) : undefined
      };
    } else {
      // Handle text message
      const { content, messageType = 'text', mediaUrl, fileName, fileSize } = await request.json();

      if (messageType === 'text' && !content) {
        return NextResponse.json({ error: 'Content required for text messages' }, { status: 400 });
      }

      messageData = {
        conversationId: id,
        sender: user._id,
        content,
        messageType,
        mediaUrl,
        fileName,
        fileSize
      };
    }

    const conversation = await Conversation.findOne({
      _id: id,
      participants: user._id
    });

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    const message = await Message.create(messageData);

    // Update conversation last message
    conversation.lastMessage = messageData.content || `[${messageData.messageType}]`;
    conversation.lastMessageAt = new Date();
    conversation.lastMessageBy = user._id;
    await conversation.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username fullName avatar');

    return NextResponse.json(populatedMessage, { status: 201 });
  } catch (error) {
    console.error('Error creating message:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
