import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tag: {
    type: String,
    default: ''
  },
  is_primary: {
    type: Boolean,
    default: false
  },
  is_default: {
    type: Boolean,
    default: false
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  address_line: {
    type: String,
    trim: true
  },
  area: {
    type: String,
    trim: true,
    default: ''
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  state: {
    type: String,
    required: true,
    trim: true
  },
  pincode: {
    type: String,
    required: true,
    trim: true
  },
  formatted_address: {
    type: String,
    trim: true,
    default: ''
  },
  latitude: {
    type: Number
  },
  longitude: {
    type: Number
  }
}, {
  timestamps: true
});

// Auto-sync address and address_line & build formatted_address if missing & sync is_primary
addressSchema.pre('save', function (next) {
  if (this.address && !this.address_line) this.address_line = this.address;
  if (this.address_line && !this.address) this.address = this.address_line;

  // Whenever an address is primary tagged, is_default MUST become true!
  if (this.is_primary || this.is_default || this.tag === 'primary') {
    this.is_primary = true;
    this.is_default = true;
    this.tag = 'primary';
  } else {
    this.is_primary = false;
    this.is_default = false;
    this.tag = '';
  }

  if (!this.formatted_address && this.city && this.pincode) {
    const areaPart = this.area ? `${this.area}, ` : '';
    const geoPart = (this.longitude !== undefined && this.latitude !== undefined && this.longitude !== null && this.latitude !== null)
      ? ` (${Number(this.longitude).toFixed(4)}, ${Number(this.latitude).toFixed(4)})`
      : '';
    this.formatted_address = `${areaPart}${this.city} - ${this.pincode}${geoPart}`;
  }

  if (typeof next === 'function') next();
});

export default mongoose.model('Address', addressSchema);

