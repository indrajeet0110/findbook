import mongoose from 'mongoose';

const shopConfigSchema = new mongoose.Schema({
  // Marketplace & Admin Settings Parameters
  platform_name: {
    type: String,
    trim: true,
    default: 'FINDBOOKS Marketplace'
  },
  seller_commission_percent: {
    type: Number,
    default: 15
  },
  shipping_subsidy_min_order: {
    type: Number,
    default: 499
  },
  support_email: {
    type: String,
    trim: true,
    default: 'support@findbooks.in'
  },
  support_phone: {
    type: String,
    trim: true,
    default: '+91 98765 43210'
  },

  // Central Shop / Hub Address Parameters
  shop_name: {
    type: String,
    required: true,
    trim: true,
    default: 'FINDBOOKS Central Hub'
  },
  address_line: {
    type: String,
    required: true,
    trim: true,
    default: 'Near University Ground, Navrangpura'
  },
  area: {
    type: String,
    required: true,
    trim: true,
    default: 'Navrangpura'
  },
  city: {
    type: String,
    required: true,
    trim: true,
    default: 'Ahmedabad'
  },
  state: {
    type: String,
    required: true,
    trim: true,
    default: 'Gujarat'
  },
  pincode: {
    type: String,
    required: true,
    trim: true,
    default: '380009'
  },
  formatted_address: {
    type: String,
    trim: true,
    default: 'Navrangpura, Ahmedabad - 380009'
  },
  latitude: {
    type: Number,
    required: true,
    default: 23.0373
  },
  longitude: {
    type: Number,
    required: true,
    default: 72.5524
  },
  is_active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model('ShopConfig', shopConfigSchema);
