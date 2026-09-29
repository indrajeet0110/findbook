import mongoose from 'mongoose';

const returnOrderSchema = new mongoose.Schema({
  order_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    unique: true
  },
  order_number: {
    type: String,
    required: true,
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
  items: [
    {
      book_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Book'
      },
      title: { type: String, trim: true },
      price: { type: Number, required: true },
      quantity: { type: Number, default: 1 },
      book_type: { type: String, default: 'new' }
    }
  ],
  return_reason: {
    type: String,
    required: true,
    trim: true
  },
  return_comments: {
    type: String,
    trim: true,
    default: ''
  },
  return_status: {
    type: String,
    enum: ['REQUESTED', 'PICKUP_ASSIGNED', 'DRIVER_ARRIVED', 'COLLECTED', 'REFUNDED', 'REJECTED'],
    default: 'REQUESTED'
  },
  return_otp: {
    type: String,
    default: () => Math.floor(1000 + Math.random() * 9000).toString(),
    trim: true
  },
  return_otp_released: {
    type: Boolean,
    default: false
  },
  driver_arrived_at: {
    type: Date,
    default: null
  },
  collection_agent_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  collection_agent_name: {
    type: String,
    trim: true,
    default: ''
  },
  collected_at: {
    type: Date,
    default: null
  },
  refund_amount: {
    type: Number,
    required: true
  },
  refund_method: {
    type: String,
    enum: ['INSTANT_UPI', 'RAZORPAY_REVERSAL', 'WALLET'],
    default: 'INSTANT_UPI'
  },
  refund_upi_id: {
    type: String,
    trim: true,
    default: ''
  },
  refund_status: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'],
    default: 'PENDING'
  },
  refund_ref: {
    type: String,
    trim: true,
    default: ''
  },
  refund_processed_at: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

export default mongoose.model('ReturnOrder', returnOrderSchema);
