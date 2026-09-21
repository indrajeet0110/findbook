import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  is_read: {
    type: Boolean,
    default: false
  },
  type: {
    type: String,
    enum: ['ORDER_UPDATE', 'PROMO', 'SYSTEM'],
    required: true
  }
}, {
  timestamps: true
});

export default mongoose.model('Notification', notificationSchema);
