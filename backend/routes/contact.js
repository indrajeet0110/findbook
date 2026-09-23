import express from 'express';
import {
  createContactMessage,
  submitContact,
  getContactMessages,
  getContactMessageById,
  updateContactMessageStatus,
  deleteContactMessage
} from '../controllers/contactController.js';

const router = express.Router();

// Public creation endpoints
router.post('/', createContactMessage);
router.post('/create', createContactMessage);

// Queries & Admin management endpoints
router.get('/', getContactMessages);
router.get('/:id', getContactMessageById);
router.put('/:id', updateContactMessageStatus);
router.patch('/:id', updateContactMessageStatus);
router.patch('/:id/status', updateContactMessageStatus);
router.delete('/:id', deleteContactMessage);

export default router;
