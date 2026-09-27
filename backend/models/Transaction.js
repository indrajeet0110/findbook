import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  transaction_id: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  order_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  order_number: {
    type: String,
    trim: true
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  recipient_name: {
    type: String,
    trim: true
  },
  role: {
    type: String,
    enum: ['buyer', 'seller', 'deliveryboy', 'platform', 'admin', 'system'],
    default: 'platform'
  },
  category: {
    type: String,
    enum: [
      'PLATFORM_CREDIT',      // Inflow from buyer (Razorpay or COD)
      'PLATFORM_COMMISSION',  // Platform margin / fee
      'SELLER_PAYOUT',        // Payout to book reseller/seller
      'DELIVERY_PAYOUT',      // Payout / commission to delivery agent
      'DELIVERY_FEE',         // Delivery charge collected
      'CUSTOMER_REFUND',      // Refund given to customer
      'SELLER_PENALTY',       // Fine/penalty deducted from seller
      'WALLET_WITHDRAWAL'     // Seller or driver bank withdrawal
    ],
    required: true
  },
  direction: {
    type: String,
    enum: ['CREDIT', 'DEBIT'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'INR'
  },
  payment_method: {
    type: String,
    enum: ['RAZORPAY', 'COD', 'BANK_TRANSFER', 'UPI', 'INTERNAL_WALLET'],
    default: 'RAZORPAY'
  },
  payment_gateway_ref: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['PENDING', 'COMPLETED', 'FAILED', 'REVERSED', 'PROCESSING'],
    default: 'COMPLETED'
  },
  statement: {
    type: String,
    required: true,
    trim: true
  },
  breakdown: {
    book_price: { type: Number, default: 0 },
    platform_commission: { type: Number, default: 0 },
    seller_earnings: { type: Number, default: 0 },
    delivery_fee: { type: Number, default: 0 },
    delivery_earnings: { type: Number, default: 0 },
    penalty_amount: { type: Number, default: 0 }
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

// Indexes for fast reporting and ledger querying
transactionSchema.index({ order_id: 1 });
transactionSchema.index({ user_id: 1, createdAt: -1 });
transactionSchema.index({ category: 1, createdAt: -1 });
transactionSchema.index({ status: 1 });

export default mongoose.model('Transaction', transactionSchema);
