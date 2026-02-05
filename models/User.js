import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
    select: false, // Don't return password by default
  },
  fullName: {
    type: String,
    default: '',
  },
  avatar: {
    type: String,
    default: '',
  }
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', UserSchema);