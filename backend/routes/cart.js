import express from 'express';
import {
  getCart,
  addToCart,
  updateCartItemQty,
  removeFromCart,
  clearCart
} from '../controllers/cartController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All cart routes require user authentication
router.use(protect);

router.route('/')
  .get(getCart)
  .post(addToCart)
  .delete(clearCart);

router.route('/:bookId')
  .put(updateCartItemQty)
  .delete(removeFromCart);

export default router;
