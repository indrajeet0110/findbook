import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tag: {
    type: String,
    enum: ['home', 'work', 'college', 'other'],
    default: 'home'
  },
  type: {
    type: String,
    enum: ['HOME', 'WORK', 'COLLEGE', 'OTHER'],
    default: 'HOME'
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
  },
  is_default: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Auto-sync address and address_line & build formatted_address if missing
addressSchema.pre('save', function (next) {
  if (this.address && !this.address_line) this.address_line = this.address;
  if (this.address_line && !this.address) this.address = this.address_line;

  if (this.tag && !this.type) this.type = this.tag.toUpperCase();
  if (this.type && !this.tag) this.tag = this.type.toLowerCase();

  if (!this.formatted_address && this.city && this.pincode) {
    const areaPart = this.area ? `${this.area}, ` : '';
    this.formatted_address = `${areaPart}${this.city} - ${this.pincode}`;
  }

  if (typeof next === 'function') next();
});

export default mongoose.model('Address', addressSchema);
