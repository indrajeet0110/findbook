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
        ref: 'Book'
      },
      title: { type: String, trim: true },
      price: {
        type: Number,
        required: true
      },
      quantity: {
        type: Number,
        default: 1
      },
      seller_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      seller_name: { type: String, trim: true },
      book_type: { type: String, default: 'reseller' },
      condition: { type: String, default: 'Good' },
      pickup_address: { type: String, trim: true }
    }
  ],
  total_amount: {
    type: Number,
    required: true
  },
  payment_method: {
    type: String,
    enum: ['RAZORPAY', 'COD', 'UPI', 'CARD', 'ONLINE'],
    default: 'RAZORPAY',
    required: true
  },
  payment_status: {
    type: String,
    enum: ['PENDING', 'PAID', 'COMPLETED', 'FAILED'],
    default: 'PENDING',
    required: true
  },
  pickup_otp: {
    type: String,
    default: () => Math.floor(1000 + Math.random() * 9000).toString(),
    trim: true
  },
  pickup_otp_released: {
    type: Boolean,
    default: false
  },
  pickup_driver_arrived_at: {
    type: Date,
    default: null
  },
  delivery_otp: {
    type: String,
    default: () => Math.floor(1000 + Math.random() * 9000).toString(),
    trim: true
  },
  delivery_otp_released: {
    type: Boolean,
    default: false
  },
  delivery_driver_arrived_at: {
    type: Date,
    default: null
  },
  delivered_at: {
    type: Date,
    default: null
  },
  cod_deposited: {
    type: Boolean,
    default: false
  },
  cod_deposited_at: {
    type: Date,
    default: null
  },
  cod_settlement_method: {
    type: String,
    enum: ['NONE', 'UPI_DRIVER', 'EOD_HUB_ADMIN', 'NET_OFF'],
    default: 'NONE'
  },
  delivery_eta: {
    type: Date,
    default: null
  },
  seller_payout_status: {
    type: String,
    enum: ['PENDING', 'COMPLETED', 'FAILED'],
    default: 'PENDING'
  },
  seller_payout_amount: {
    type: Number,
    default: 0
  },
  driver_payout_status: {
    type: String,
    enum: ['PENDING', 'COMPLETED', 'FAILED'],
    default: 'PENDING'
  },
  driver_payout_amount: {
    type: Number,
    default: 0
  },
  razorpay_order_id: {
    type: String,
    trim: true
  },
  razorpay_payment_id: {
    type: String,
    trim: true
  },
  razorpay_signature: {
    type: String,
    trim: true
  },
  order_status: {
    type: String,
    enum: [
      'PLACED',
      'CONFIRMED',
      'PICKED_UP',
      'DISPATCHED',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'CANCELLED',
      'RETURNED'
    ],
    default: 'PLACED',
    required: true
  },
  // 2-Stage Lifecycle Fields (Collections vs Deliveries)
  collection_status: {
    type: String,
    enum: ['NOT_APPLICABLE', 'PENDING', 'ASSIGNED', 'COLLECTED', 'FAILED'],
    default: 'PENDING'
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
  collection_agent_phone: {
    type: String,
    trim: true,
    default: ''
  },
  collected_at: {
    type: Date,
    default: null
  },

  delivery_status: {
    type: String,
    enum: ['WAITING_COLLECTION', 'READY_FOR_DISPATCH', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'],
    default: 'WAITING_COLLECTION'
  },
  delivery_agent_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  delivery_agent_name: {
    type: String,
    trim: true,
    default: ''
  },
  delivery_agent_phone: {
    type: String,
    trim: true,
    default: ''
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
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: null
  },
  review_comment: {
    type: String,
    trim: true,
    default: ''
  },
  rated_at: {
    type: Date
  },

  // Reference to ReturnOrder Schema (Separated for clean modular architecture)
  return_order_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ReturnOrder',
    default: null
  },
  is_return_requested: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

export default mongoose.model('Order', orderSchema);
