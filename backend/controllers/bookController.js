import Book from '../models/Book.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import BookFilterMapping from '../models/BookFilterMapping.js';

// @desc    Get all books with optional search, filter, pagination
// @route   GET /api/books
export const getBooks = async (req, res) => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      sort,
      status = 'ACTIVE',
      book_type
    } = req.query;

    let query = {};

    if (status !== 'ALL') {
      query.status = status;
    }

    // Single book_type field filter: 'new' or 'reseller'
    if (book_type && book_type.toLowerCase() !== 'all') {
      query.book_type = book_type.toLowerCase();
    }

    // Text search on title or author
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author_or_publisher: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } }
      ];
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query.expected_price = {};
      if (minPrice) query.expected_price.$gte = Number(minPrice);
      if (maxPrice) query.expected_price.$lte = Number(maxPrice);
    }

    // Category filter (Supports parent category and child subcategories recursively)
    const categoryQueryId = req.query.category_id;
    let targetCatId = null;

    if (categoryQueryId) {
      targetCatId = categoryQueryId;
    } else if (category) {
      const foundCategory = await Category.findOne({
        name: { $regex: category, $options: 'i' }
      });
      if (foundCategory) {
        targetCatId = foundCategory._id;
      }
    }

    if (targetCatId) {
      // Find all direct children and grandchildren categories
      const childCats = await Category.find({ parent_id: targetCatId }).select('_id');
      const childIds = childCats.map(c => c._id);
      const grandChildCats = await Category.find({ parent_id: { $in: childIds } }).select('_id');
      const allFamilyIds = [targetCatId, ...childIds, ...grandChildCats.map(c => c._id)];
      query.category_id = { $in: allFamilyIds };
    }

    // Sorting
    let sortOptions = { createdAt: -1 };
    if (sort === 'price_asc') sortOptions = { expected_price: 1 };
    if (sort === 'price_desc') sortOptions = { expected_price: -1 };
    if (sort === 'oldest') sortOptions = { createdAt: 1 };

    const books = await Book.find(query)
      .populate('seller_id', 'firstName lastName email')
      .populate({
        path: 'category_id',
        select: 'name slug level parent_id',
        populate: { path: 'parent_id', select: 'name slug level' }
      })
      .sort(sortOptions)
      .lean();

    const bookIds = books.map(b => b._id);
    const allMappings = await BookFilterMapping.find({ book_id: { $in: bookIds } })
      .populate({
        path: 'filter_option_id',
        populate: { path: 'filter_group_id', select: 'name' }
      })
      .lean();

    const booksWithMappings = books.map(b => ({
      ...b,
      mappings: allMappings.filter(m => m.book_id?.toString() === b._id?.toString()),
      filter_option_ids: allMappings
        .filter(m => m.book_id?.toString() === b._id?.toString())
        .map(m => m.filter_option_id?._id || m.filter_option_id)
    }));

    res.json({
      success: true,
      count: booksWithMappings.length,
      data: booksWithMappings
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single book by ID with mappings
// @route   GET /api/books/:id
export const getBookById = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id)
      .populate('seller_id', 'firstName lastName email phone')
      .populate({
        path: 'category_id',
        select: 'name slug level parent_id',
        populate: { path: 'parent_id', select: 'name slug level' }
      });

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const mappings = await BookFilterMapping.find({ book_id: book._id })
      .populate({
        path: 'filter_option_id',
        populate: { path: 'filter_group_id', select: 'name' }
      });

    res.json({
      success: true,
      data: {
        ...book.toObject(),
        mappings
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new book listing with filter mappings
// @route   POST /api/books
export const createBook = async (req, res) => {
  try {
    const {
      title,
      author,
      author_or_publisher,
      original_price,
      expected_price,
      image_front_url,
      image_back_url,
      price_page_image_url,
      category_id,
      disc,
      filter_option_ids,
      book_type
    } = req.body;

    const seller_id = req.user ? req.user.id || req.user._id : req.body.seller_id;

    const origPrice = Number(original_price) || 500;
    const expPrice = Number(expected_price) || 250;
    const discount = disc || `${Math.round(((origPrice - expPrice) / (origPrice || 1)) * 100)}% OFF`;

    const newBook = new Book({
      seller_id,
      title,
      author_or_publisher: author_or_publisher || author || 'Unknown Author',
      author: author || author_or_publisher || 'Unknown Author',
      original_price: origPrice,
      orig: origPrice,
      expected_price: expPrice,
      price: expPrice,
      image_front_url: image_front_url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=80&w=600&auto=format&fit=crop',
      image_back_url: image_back_url || '',
      price_page_image_url: price_page_image_url || '',
      category_id: category_id || null,
      book_type: book_type ? book_type.toLowerCase() : 'reseller',
      disc: discount,
      status: 'ACTIVE'
    });

    const savedBook = await newBook.save();

    // If filter options provided, create BookFilterMapping records
    if (Array.isArray(filter_option_ids) && filter_option_ids.length > 0) {
      const mappingDocs = filter_option_ids.map(optId => ({
        book_id: savedBook._id,
        filter_option_id: optId
      }));
      try {
        await BookFilterMapping.insertMany(mappingDocs, { ordered: false });
      } catch (mapErr) {
        // Ignore duplicate key errors if any
      }
    }

    res.status(201).json({
      success: true,
      message: 'Book listed successfully for sale!',
      data: savedBook
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update book listing
// @route   PUT /api/books/:id
export const updateBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    // Check ownership if user is not admin
    if (req.user && req.user.role !== 'ADMIN' && book.seller_id && book.seller_id.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this listing' });
    }

    const updateData = { ...req.body };
    if (updateData.category_id === '' || updateData.category_id === 'null') {
      updateData.category_id = null;
    }
    if (updateData.original_price !== undefined) updateData.original_price = Number(updateData.original_price);
    if (updateData.expected_price !== undefined) updateData.expected_price = Number(updateData.expected_price);

    const updatedBook = await Book.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (Array.isArray(req.body.filter_option_ids)) {
      await BookFilterMapping.deleteMany({ book_id: req.params.id });
      if (req.body.filter_option_ids.length > 0) {
        const mappingDocs = req.body.filter_option_ids.map(optId => ({
          book_id: req.params.id,
          filter_option_id: optId
        }));
        await BookFilterMapping.insertMany(mappingDocs, { ordered: false });
      }
    }

    res.json({ success: true, message: 'Book updated successfully', data: updatedBook });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete or Deactivate book listing
// @route   DELETE /api/books/:id
export const deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    await BookFilterMapping.deleteMany({ book_id: req.params.id });
    await Book.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: 'Book listing removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get books listed by the authenticated seller
// @route   GET /api/books/seller/my-listings
export const getMyListings = async (req, res) => {
  try {
    const userId = req.user ? req.user.id || req.user._id : null;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    const listings = await Book.find({ seller_id: userId }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: listings.length,
      data: listings
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// BOOK FILTER MAPPINGS CONTROLLERS
// ==========================================

export const getBookFilterMappings = async (req, res) => {
  try {
    const { book_id, filter_option_id } = req.query;
    let query = {};
    if (book_id) query.book_id = book_id;
    if (filter_option_id) query.filter_option_id = filter_option_id;

    const mappings = await BookFilterMapping.find(query)
      .populate('book_id', 'title price')
      .populate({
        path: 'filter_option_id',
        populate: { path: 'filter_group_id', select: 'name' }
      });

    res.json({
      success: true,
      count: mappings.length,
      data: mappings
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getBookFilterMappingById = async (req, res) => {
  try {
    const mapping = await BookFilterMapping.findById(req.params.id)
      .populate('book_id', 'title price')
      .populate({
        path: 'filter_option_id',
        populate: { path: 'filter_group_id', select: 'name' }
      });

    if (!mapping) {
      return res.status(404).json({ success: false, message: 'Book filter mapping not found' });
    }

    res.json({ success: true, data: mapping });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createBookFilterMapping = async (req, res) => {
  try {
    const { book_id, filter_option_id } = req.body;
    if (!book_id || !filter_option_id) {
      return res.status(400).json({ success: false, message: 'book_id and filter_option_id are required' });
    }

    const mapping = new BookFilterMapping({ book_id, filter_option_id });
    const saved = await mapping.save();

    res.status(201).json({
      success: true,
      message: 'Book filter mapped successfully!',
      data: saved
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteBookFilterMapping = async (req, res) => {
  try {
    await BookFilterMapping.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Book filter mapping removed' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
