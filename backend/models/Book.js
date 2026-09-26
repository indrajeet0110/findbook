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
  description: {
    type: String,
    trim: true,
    default: ''
  },
  rating: {
    type: String,
    default: '0.0★'
  },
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
  }
}, {
  timestamps: true
});

export default mongoose.model('Book', bookSchema);
