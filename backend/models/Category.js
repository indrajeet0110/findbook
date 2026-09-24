import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    trim: true,
    lowercase: true,
    index: true
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },

  // 1. Hierarchy: Self-referencing parent for 3-tier mega-menus
  parent_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    default: null,
    index: true
  },
  level: {
    type: Number,
    enum: [1, 2, 3],
    default: 1
  },

  // 2. Display sequence on Navbar and Homepage
  order: {
    type: Number,
    default: 0
  },

  // 3. Category Visibility Toggle (Soft Disable without corrupting books)
  is_active: {
    type: Boolean,
    default: true,
    index: true
  },

  // 4. Visual assets for Homepage Tiles & Icons
  icon: {
    type: String,
    trim: true,
    default: 'BookOpen'
  },
  image_url: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true
});

// Auto-generate slug before saving if not explicitly provided
categorySchema.pre('save', function (next) {
  if (this.name && !this.slug) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }
  if (typeof next === 'function') next();
});

// Compound index for instant mega-menu & active category queries
categorySchema.index({ parent_id: 1, is_active: 1, order: 1 });

export default mongoose.model('Category', categorySchema);
