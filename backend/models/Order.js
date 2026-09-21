import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  order_number: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  buyer_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  delivery_address_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Address'
  },
  total_amount: {
    type: Number,
    required: true
  },
  payment_method: {
    type: String,
    enum: ['UPI', 'CARD', 'COD'],
    required: true
  },
  payment_status: {
    type: String,
    enum: ['PENDING', 'PAID', 'FAILED'],
    default: 'PENDING',
    required: true
  },
  order_status: {
    type: String,
    enum: [
      'PLACED',
      'CONFIRMED',
      'DISPATCHED',
      'PICKED_UP',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'CANCELLED',
      'RETURNED'
    ],
    default: 'PLACED',
    required: true
  },
  delivery_eta: {
    type: Date
  },
  delivery_agent_name: {
    type: String,
    trim: true
  },
  delivery_agent_phone: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

export default mongoose.model('Order', orderSchema);
