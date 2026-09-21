import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    trim: true
  },
  firstName: {
    type: String,
    trim: true
  },
  lastName: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'deliveryboy'],
    default: 'user',
    trim: true
  },
  department: {
    type: String,
    trim: true,
    default: 'Platform Administration'
  },
  empId: {
    type: String,
    trim: true
  },
  refreshToken: {
    type: String
  }
}, {
  timestamps: true
});

export default mongoose.model('User', userSchema);
