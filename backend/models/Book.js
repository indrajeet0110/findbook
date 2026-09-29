import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema({
  seller_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  category_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  author_or_publisher: {
    type: String,
    required: true,
    trim: true
  },
  original_price: {
    type: Number,
    required: true
  },
  expected_price: {
    type: Number,
    required: true
  },
  image_front_url: {
    type: String,
    trim: true
  },
  image_back_url: {
    type: String,
    trim: true
  },
  price_page_image_url: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['ACTIVE', 'INACTIVE', 'SOLD', 'SOLD_OUT', 'OUT_OF_STOCK'],
    default: 'ACTIVE'
  },
  book_type: {
    type: String,
    enum: ['new', 'reseller'],
    default: 'reseller',
    lowercase: true,
    trim: true
  },
  condition: {
    type: String,
    enum: ['Brand New', 'Like New', 'Good', 'Fair', 'Poor'],
    default: function() {
      return this.book_type === 'new' ? 'Brand New' : 'Good';
    }
  },
  stock: {
    type: Number,
    default: function() {
      return this.book_type === 'new' ? 10 : 1;
    },
    min: 0
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  rating: {
    type: String,
    default: '0.0★'
  },
  rating_avg: {
    type: Number,
    default: 0.0,
    min: 0,
    max: 5
  },
  ratings_count: {
    type: Number,
    default: 0
  },
  reviews: [
    {
      user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      user_name: { type: String, trim: true },
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true },
      order_number: { type: String, trim: true },
      createdAt: { type: Date, default: Date.now }
    }
  ],
  tags: {
    type: [String],
    default: []
  },
  is_bestseller: {
    type: Boolean,
    default: false
  },
  is_trending: {
    type: Boolean,
    default: false
  },
  pickup_address: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true
});

// Auto-sanitize reviews field if it comes from legacy records or requests as a primitive (e.g. 0 or '0')
bookSchema.pre('validate', function(next) {
  if (this.reviews !== undefined && !Array.isArray(this.reviews)) {
    if (typeof this.reviews === 'number' || typeof this.reviews === 'string') {
      const parsed = Number(this.reviews);
      if (!isNaN(parsed) && !this.ratings_count) {
        this.ratings_count = parsed;
      }
    }
    this.reviews = [];
  }
  if (typeof next === 'function') next();
});

bookSchema.pre('save', function(next) {
  if (this.reviews !== undefined && !Array.isArray(this.reviews)) {
    this.reviews = [];
  }
  if (typeof next === 'function') next();
});

export default mongoose.model('Book', bookSchema);
