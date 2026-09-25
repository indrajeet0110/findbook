import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema({
  seller_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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
    enum: ['ACTIVE', 'INACTIVE', 'SOLD'],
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

  // Backward compatibility fields for UI catalog cards
  author: {
    type: String
  },
  price: {
    type: Number
  },
  orig: {
    type: Number
  },
  rating: {
    type: String,
    default: '0.0★'
  },
  reviews: {
    type: String,
    default: '0'
  },
  review: {
    type: String,
    default: ''
  },
  color: {
    type: String,
    default: 'bg-slate-700'
  },
  disc: {
    type: String
  }
}, {
  timestamps: true
});

// Pre-save middleware to keep alias fields synced
bookSchema.pre('save', function (next) {
  if (this.author_or_publisher && !this.author) this.author = this.author_or_publisher;
  if (this.author && !this.author_or_publisher) this.author_or_publisher = this.author;
  if (this.expected_price != null && this.price == null) this.price = this.expected_price;
  if (this.price != null && this.expected_price == null) this.expected_price = this.price;
  if (this.original_price != null && this.orig == null) this.orig = this.original_price;
  if (this.orig != null && this.original_price == null) this.original_price = this.orig;
  if (typeof next === 'function') next();
});

export default mongoose.model('Book', bookSchema);
