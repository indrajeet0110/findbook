import express from 'express';
import {
  getDeliveryMetrics,
  getDeliveryTasks,
  updateDeliveryTaskStatus,
  reportTaskIssue,
  collectDoorstepPenalty,
  getDeliveryHistory
} from '../controllers/deliveryController.js';

const router = express.Router();

router.get('/metrics', getDeliveryMetrics);
router.get('/tasks', getDeliveryTasks);
router.put('/tasks/:orderId/status', updateDeliveryTaskStatus);
router.post('/tasks/:orderId/report-issue', reportTaskIssue);
router.post('/tasks/:orderId/collect-penalty', collectDoorstepPenalty);
router.get('/history', getDeliveryHistory);

export default router;
