import express from 'express';
import {
  register,
  login,
  adminRegister,
  adminLogin,
  refreshAccessToken,
  logout,
  getProfile,
  updateProfile
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// General User Auth
router.post('/register', register);
router.post('/login', login);

// Admin Auth with Secret Key Verification
router.post('/admin/register', adminRegister);
router.post('/admin/login', adminLogin);

// Token Management
router.post('/refresh', refreshAccessToken);
router.post('/logout', logout);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.patch('/profile', protect, updateProfile);

export default router;
