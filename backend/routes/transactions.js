import express from 'express';
import {
  getAllTransactions,
  getMyTransactions,
  updateTransactionStatus,
  createManualTransaction,
  getTransactionStats
} from '../controllers/transactionController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// User / Seller / Driver statements
router.get('/my', protect, getMyTransactions);

// Admin financial ledger & metrics
router.get('/', protect, adminOnly, getAllTransactions);
router.get('/stats', protect, adminOnly, getTransactionStats);
router.post('/manual', protect, adminOnly, createManualTransaction);
router.put('/:id/status', protect, adminOnly, updateTransactionStatus);

export default router;
