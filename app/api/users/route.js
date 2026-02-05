import dbConnect from '@/lib/db';
import User from '@/models/User';
import { NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';

export async function GET(request) {
  const currentUser = await verifyAuth();
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';

  try {
    let query = {
      _id: { $ne: currentUser._id } // Exclude self
    };

    if (search) {
      query.username = { $regex: search, $options: 'i' };
    }

    const users = await User.find(query).select('username fullName avatar');
    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}