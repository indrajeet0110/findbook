import express from 'express';
import { 
  getMyAddresses, 
  createAddress, 
  updateAddress, 
  deleteAddress, 
  setPrimaryAddress,
  setDefaultAddress 
} from '../controllers/addressController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, getMyAddresses);
router.post('/', protect, createAddress);
router.put('/:id', protect, updateAddress);
router.delete('/:id', protect, deleteAddress);
router.put('/:id/primary', protect, setPrimaryAddress);
router.put('/:id/default', protect, setDefaultAddress);

export default router;

