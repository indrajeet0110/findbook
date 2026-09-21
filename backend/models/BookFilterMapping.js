import mongoose from 'mongoose';

const bookFilterMappingSchema = new mongoose.Schema({
  book_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: true
  },
  filter_option_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FilterOption',
    required: true
  }
}, {
  timestamps: true
});

// Composite unique index on book_id and filter_option_id
bookFilterMappingSchema.index({ book_id: 1, filter_option_id: 1 }, { unique: true });

export default mongoose.model('BookFilterMapping', bookFilterMappingSchema);
