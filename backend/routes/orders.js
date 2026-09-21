import express from 'express';
import { 
  createOrder, 
  getMyOrders, 
  getOrderByNumber, 
  cancelOrder, 
  updateOrderStatus 
} from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, createOrder);
router.get('/my-orders', protect, getMyOrders);
router.get('/:orderIdentifier', getOrderByNumber);
router.put('/:id/cancel', protect, cancelOrder);
router.put('/:id/status', protect, updateOrderStatus);

export default router;
