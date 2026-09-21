import mongoose from 'mongoose';

const filterOptionSchema = new mongoose.Schema({
  filter_group_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FilterGroup',
    required: true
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
  }
}, {
  timestamps: true
});

export default mongoose.model('FilterOption', filterOptionSchema);
