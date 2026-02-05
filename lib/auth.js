import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import dbConnect from './db';
import User from '@/models/User';

export async function verifyAuth() {
  await dbConnect();
  const cookieStore = await cookies();
  const token = cookieStore.get('token');

  if (!token) return null;

  try {
    const decoded = jwt.verify(token.value, process.env.JWT_SECRET);
    return await User.findById(decoded.userId);
  } catch (error) {
    return null;
  }
}
