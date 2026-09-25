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
  items: [
    {
      book_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Book',
        required: true
      },
      price: {
        type: Number,
        required: true
      },
      quantity: {
        type: Number,
        default: 1
      }
    }
  ],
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
  },
  collection_issue: {
    has_issue: { type: Boolean, default: false },
    issue_type: { 
      type: String, 
      enum: ['NONE', 'SELLER_SOLD_OUTSIDE', 'SELLER_UNAVAILABLE', 'DAMAGED_CONDITION', 'CUSTOMER_UNAVAILABLE', 'OTHER'], 
      default: 'NONE' 
    },
    issue_reason: { type: String, default: '' },
    reported_by_driver: { type: String, default: '' },
    reported_at: { type: Date },
    penalty_charged_to_seller: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

export default mongoose.model('Order', orderSchema);
