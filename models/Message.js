import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  content: {
    type: String,
    required: false, // Optional for media messages
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'audio', 'document', 'call'],
    default: 'text',
  },
  callId: {
    type: String, // PeerJS ID for the call
    required: false,
  },
  callStatus: {
    type: String,
    enum: ['missed', 'ended', 'ongoing'],
    required: false,
  },
  mediaUrl: {
    type: String, // URL to the uploaded media file
    required: false,
  },
  fileName: {
    type: String, // Original filename for documents
    required: false,
  },
  fileSize: {
    type: Number, // File size in bytes
    required: false,
  },
  readBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }]
}, { timestamps: true });

export default mongoose.models.Message || mongoose.model('Message', MessageSchema);