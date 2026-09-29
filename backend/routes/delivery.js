import express from 'express';
import {
  getDeliveryMetrics,
  getDeliveryTasks,
  updateDeliveryTaskStatus,
  reportTaskIssue,
  collectDoorstepPenalty,
  getDeliveryHistory,
  arriveAtPickupLocation,
  arriveAtDeliveryLocation,
  depositDriverCodUpi,
  acknowledgeEodHubCashDeposit,
  getEodDriverSettlements,
  arriveAtReturnPickup,
  verifyReturnPickupOtp
} from '../controllers/deliveryController.js';

const router = express.Router();

router.get('/metrics', getDeliveryMetrics);
router.get('/tasks', getDeliveryTasks);
router.put('/tasks/:orderId/status', updateDeliveryTaskStatus);
router.post('/tasks/:orderId/arrive-pickup', arriveAtPickupLocation);
router.post('/tasks/:orderId/arrive-delivery', arriveAtDeliveryLocation);
router.post('/tasks/:orderId/report-issue', reportTaskIssue);
router.post('/tasks/:orderId/collect-penalty', collectDoorstepPenalty);
router.get('/history', getDeliveryHistory);

// Collection Cluster Return Endpoints
router.post('/returns/:returnId/arrive', arriveAtReturnPickup);
router.post('/returns/:returnId/verify-otp', verifyReturnPickupOtp);

// COD Cash Deposit & EOD Settlements Endpoints
router.post('/cod-deposit/upi', depositDriverCodUpi);
router.post('/cod-deposit/eod-admin', acknowledgeEodHubCashDeposit);
router.get('/eod-settlements', getEodDriverSettlements);

export default router;
