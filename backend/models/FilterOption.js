import mongoose from 'mongoose';

const filterOptionSchema = new mongoose.Schema({
  filter_group_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FilterGroup',
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    trim: true,
    lowercase: true
  },
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index to quickly fetch ordered options for a filter group
filterOptionSchema.index({ filter_group_id: 1, order: 1 });

export default mongoose.model('FilterOption', filterOptionSchema);
