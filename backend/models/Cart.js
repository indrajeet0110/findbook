import mongoose from 'mongoose';

// Single unified Cart schema: each user has one cart document with all items stored in an embedded array
const cartSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  items: [
    {
      book_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Book',
        required: true
      },
      qty: {
        type: Number,
        default: 1,
        min: 1
      },
      price: {
        type: Number,
        required: true
      },
      added_at: {
        type: Date,
        default: Date.now
      }
    }
  ]
}, {
  timestamps: true
});

export default mongoose.model('Cart', cartSchema);
