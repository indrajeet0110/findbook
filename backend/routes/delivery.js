import express from 'express';
import {
  getDeliveryMetrics,
  getDeliveryTasks,
  updateDeliveryTaskStatus,
  getDeliveryHistory
} from '../controllers/deliveryController.js';

const router = express.Router();

router.get('/metrics', getDeliveryMetrics);
router.get('/tasks', getDeliveryTasks);
router.put('/tasks/:orderId/status', updateDeliveryTaskStatus);
router.get('/history', getDeliveryHistory);

export default router;
