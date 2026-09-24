import mongoose from 'mongoose';

const filterOptionSchema = new mongoose.Schema({
  subcategory_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subcategory',
    index: true
  },
  filter_group_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subcategory',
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
  timestamps: true,
  collection: 'filteroptions'
});

// Auto sync subcategory_id and filter_group_id
filterOptionSchema.pre('save', function (next) {
  if (this.subcategory_id && !this.filter_group_id) {
    this.filter_group_id = this.subcategory_id;
  } else if (this.filter_group_id && !this.subcategory_id) {
    this.subcategory_id = this.filter_group_id;
  }
  if (this.name && !this.slug) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }
  if (typeof next === 'function') next();
});

// Indexes for fast lookup
filterOptionSchema.index({ subcategory_id: 1, order: 1 });
filterOptionSchema.index({ filter_group_id: 1, order: 1 });

const FilterOption = mongoose.models.FilterOption || mongoose.model('FilterOption', filterOptionSchema);
export default FilterOption;
