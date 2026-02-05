import dbConnect from '@/lib/db';
import Message from '@/models/Message';
import { NextResponse } from 'next/server';

export async function GET() {
  await dbConnect();
  try {
    const messages = await Message.find({}).sort({ createdAt: 1 }).limit(50);
    return NextResponse.json(messages);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  await dbConnect();
  try {
    const { content, sender } = await request.json();
    if (!content || !sender) {
      return NextResponse.json({ error: 'Missing content or sender' }, { status: 400 });
    }
    const message = await Message.create({ content, sender });
    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
