import mongoose from 'mongoose';

const filterGroupSchema = new mongoose.Schema({
  category_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  is_required: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

export default mongoose.model('FilterGroup', filterGroupSchema);
