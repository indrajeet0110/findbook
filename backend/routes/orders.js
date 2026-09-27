import express from 'express';
import { 
  createOrder, 
  getMyOrders, 
  getSellerOrders,
  getOrderByNumber, 
  cancelOrder, 
  updateOrderStatus,
  createRazorpayOrder,
  verifyRazorpayPayment,
  rateOrderAndBooks
} from '../controllers/orderController.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, createOrder);
router.post('/razorpay/create-order', protect, createRazorpayOrder);
router.post('/razorpay/verify', protect, verifyRazorpayPayment);
router.get('/my-orders', protect, getMyOrders);
router.get('/seller-orders', protect, getSellerOrders);
router.get('/:orderIdentifier', getOrderByNumber);
router.post('/:orderIdentifier/rate', optionalAuth, rateOrderAndBooks);
router.put('/:id/cancel', protect, cancelOrder);
router.put('/:id/status', protect, updateOrderStatus);

export default router;

