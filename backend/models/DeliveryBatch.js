import mongoose from 'mongoose';

const deliveryBatchSchema = new mongoose.Schema({
  batch_number: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  delivery_partner_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  delivery_partner_name: {
    type: String,
    default: 'Unassigned'
  },
  area_name: {
    type: String,
    required: true,
    trim: true
  },
  radius_km: {
    type: Number,
    default: 5
  },
  total_distance_km: {
    type: Number,
    default: 0
  },
  estimated_duration_mins: {
    type: Number,
    default: 30
  },
  status: {
    type: String,
    enum: ['SUGGESTED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
    default: 'SUGGESTED'
  },
  stops: [{
    stop_sequence: {
      type: Number,
      required: true
    },
    type: {
      type: String,
      enum: ['PICKUP', 'DROP'],
      required: true
    },
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order'
    },
    order_number: String,
    book_title: String,
    contact_name: String,
    contact_phone: String,
    address: String,
    area: String,
    city: String,
    pincode: String,
    latitude: Number,
    longitude: Number,
    status: {
      type: String,
      enum: ['PENDING', 'COMPLETED', 'FAILED'],
      default: 'PENDING'
    },
    completed_at: Date
  }]
}, {
  timestamps: true
});

export default mongoose.model('DeliveryBatch', deliveryBatchSchema);
