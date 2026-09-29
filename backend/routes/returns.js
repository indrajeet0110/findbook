import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  createReturnRequest,
  getReturnOrderByOrderId,
  getMyReturnOrders
} from '../controllers/returnOrderController.js';

const router = express.Router();

router.post('/request', protect, createReturnRequest);
router.get('/order/:orderId', protect, getReturnOrderByOrderId);
router.get('/my-returns', protect, getMyReturnOrders);

export default router;
