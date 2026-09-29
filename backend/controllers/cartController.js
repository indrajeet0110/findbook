import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Book from '../models/Book.js';

// @desc    Get current user's cart
// @route   GET /api/cart
// @access  Private
export const getCart = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    let cart = await Cart.findOne({ user_id: userId })
      .populate({
        path: 'items.book_id',
        select: 'title author_or_publisher original_price expected_price image_front_url book_type condition stock status seller_id'
      });

    if (!cart) {
      cart = { user_id: userId, items: [] };
    }

    res.json({
      success: true,
      data: cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cart: ' + error.message
    });
  }
};

// @desc    Add book to user's cart (appends to items array in user's single cart document)
// @route   POST /api/cart
// @access  Private
export const addToCart = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { book_id, qty = 1, price } = req.body;

    if (!book_id) {
      return res.status(400).json({ success: false, message: 'Book ID is required' });
    }

    const isValidId = mongoose.Types.ObjectId.isValid(book_id);
    const book = isValidId ? await Book.findById(book_id) : await Book.findOne({ _id: book_id }).catch(() => null);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const itemPrice = Number(price ?? book.expected_price ?? book.price ?? 0);
    const quantity = Math.max(1, Number(qty) || 1);

    let cart = await Cart.findOne({ user_id: userId });

    if (!cart) {
      // Create user's single cart document with book inside items array
      cart = await Cart.create({
        user_id: userId,
        items: [{
          book_id,
          qty: quantity,
          price: itemPrice
        }]
      });
    } else {
      // User's cart already exists; add to or increment items array (no separate cart document created)
      const existingItemIndex = cart.items.findIndex(
        item => String(item.book_id) === String(book_id)
      );

      if (existingItemIndex > -1) {
        cart.items[existingItemIndex].qty += quantity;
      } else {
        cart.items.push({
          book_id,
          qty: quantity,
          price: itemPrice
        });
      }

      await cart.save();
    }

    cart = await Cart.findById(cart._id).populate({
      path: 'items.book_id',
      select: 'title author_or_publisher original_price expected_price image_front_url book_type condition stock status seller_id'
    });

    res.status(200).json({
      success: true,
      message: `Added "${book.title}" to cart`,
      data: cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to add item to cart: ' + error.message
    });
  }
};

// @desc    Update quantity of a book in user's cart
// @route   PUT /api/cart/:bookId
// @access  Private
export const updateCartItemQty = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { bookId } = req.params;
    const { qty } = req.body;

    let cart = await Cart.findOne({ user_id: userId });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    const quantity = Number(qty);
    if (quantity <= 0) {
      cart.items = cart.items.filter(item => String(item.book_id) !== String(bookId));
    } else {
      const item = cart.items.find(item => String(item.book_id) === String(bookId));
      if (item) {
        item.qty = quantity;
      }
    }

    await cart.save();

    cart = await Cart.findById(cart._id).populate({
      path: 'items.book_id',
      select: 'title author_or_publisher original_price expected_price image_front_url book_type condition stock status seller_id'
    });

    res.json({
      success: true,
      data: cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update cart: ' + error.message
    });
  }
};

// @desc    Remove book from user's cart
// @route   DELETE /api/cart/:bookId
// @access  Private
export const removeFromCart = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { bookId } = req.params;

    let cart = await Cart.findOne({ user_id: userId });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    cart.items = cart.items.filter(item => String(item.book_id) !== String(bookId));
    await cart.save();

    cart = await Cart.findById(cart._id).populate({
      path: 'items.book_id',
      select: 'title author_or_publisher original_price expected_price image_front_url book_type condition stock status seller_id'
    });

    res.json({
      success: true,
      message: 'Item removed from cart',
      data: cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to remove item from cart: ' + error.message
    });
  }
};

// @desc    Clear user's cart
// @route   DELETE /api/cart
// @access  Private
export const clearCart = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    let cart = await Cart.findOne({ user_id: userId });
    if (cart) {
      cart.items = [];
      await cart.save();
    }

    res.json({
      success: true,
      message: 'Cart cleared',
      data: { user_id: userId, items: [] }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to clear cart: ' + error.message
    });
  }
};
