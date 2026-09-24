import mongoose from 'mongoose';

const filterGroupSchema = new mongoose.Schema({
  category_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  is_required: {
    type: Boolean,
    default: false
  },
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index to quickly fetch ordered filter groups for a category
filterGroupSchema.index({ category_id: 1, order: 1 });

export default mongoose.model('FilterGroup', filterGroupSchema);
