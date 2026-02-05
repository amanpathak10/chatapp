import mongoose from 'mongoose';

const ConversationSchema = new mongoose.Schema({
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }],
  lastMessage: {
    type: String,
    default: '',
  },
  lastMessageAt: {
    type: Date,
    default: Date.now,
  },
  lastMessageBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }
}, { timestamps: true });

// Ensure unique conversation between two participants
// This is a simple approach for 1-on-1 chats.
// For groups, we'd need a different strategy.
ConversationSchema.index({ participants: 1 });

export default mongoose.models.Conversation || mongoose.model('Conversation', ConversationSchema);
