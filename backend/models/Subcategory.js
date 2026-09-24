import mongoose from 'mongoose';

const subcategorySchema = new mongoose.Schema({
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
  slug: {
    type: String,
    trim: true,
    lowercase: true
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
  timestamps: true,
  collection: 'subcategories'
});

// Auto-generate slug before saving if not explicitly provided
subcategorySchema.pre('save', function (next) {
  if (this.name && !this.slug) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }
  if (typeof next === 'function') next();
});

// Index to quickly fetch ordered subcategories for a category
subcategorySchema.index({ category_id: 1, order: 1 });

const Subcategory = mongoose.models.Subcategory || mongoose.model('Subcategory', subcategorySchema);
export default Subcategory;
