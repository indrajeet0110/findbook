import express from 'express';
import {
  getAdminMetrics,
  getAdminOrders,
  updateAdminOrderStatus,
  getAdminUsers,
  toggleUserStatus,
  getAdminResellers,
  getAdminDeliveries,
  getAdminReturns,
  getAdminReports,
  moderateListing
} from '../controllers/adminController.js';
import { adminRegister, adminLogin } from '../controllers/authController.js';
import {
  getHubAddress,
  updateHubAddress,
  getAiBatches,
  assignBatch,
  getDriverEodPayouts,
  transferDriverPayout
} from '../controllers/hubController.js';

const router = express.Router();

// Admin Authentication
router.post('/register', adminRegister);
router.post('/login', adminLogin);

// Admin Operations (Real Data from MongoDB)
router.get('/metrics', getAdminMetrics);
router.get('/orders', getAdminOrders);
router.put('/orders/:id/status', updateAdminOrderStatus);
router.get('/users', getAdminUsers);
router.put('/users/:id/toggle-status', toggleUserStatus);
router.get('/resellers', getAdminResellers);
router.get('/deliveries', getAdminDeliveries);
router.get('/returns', getAdminReturns);
router.get('/reports', getAdminReports);
router.put('/listings/:id/status', moderateListing);

// Hub, AI Hyperlocal Batches & EOD Payouts Aliases
router.get('/hub-address', getHubAddress);
router.put('/hub-address', updateHubAddress);
router.get('/settings', getHubAddress);
router.put('/settings', updateHubAddress);
router.get('/hub/address', getHubAddress);
router.put('/hub/address', updateHubAddress);
router.get('/ai-batches', getAiBatches);
router.post('/assign-batch', assignBatch);
router.get('/eod-payouts', getDriverEodPayouts);
router.post('/eod-payouts/transfer', transferDriverPayout);

export default router;
