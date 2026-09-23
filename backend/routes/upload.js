import express from 'express';
import { uploadToCloudinary } from '../config/cloudinary.js';

const router = express.Router();

// @desc    Check if Cloudinary is configured
// @route   GET /api/upload/status
router.get('/status', (req, res) => {
  const isConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );

  res.json({
    success: true,
    configured: isConfigured,
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
    message: isConfigured 
      ? 'Cloudinary is configured and ready for uploads.' 
      : 'Cloudinary environment variables missing in .env.'
  });
});

// @desc    Upload single image (Base64 data URI or HTTP URL) to Cloudinary
// @route   POST /api/upload/image
router.post('/image', async (req, res) => {
  try {
    const { image, folder = 'findbooks/books' } = req.body;

    if (!image) {
      return res.status(400).json({
        success: false,
        message: 'No image provided. Pass a base64 data URI or image URL in req.body.image'
      });
    }

    const uploadResult = await uploadToCloudinary(image, folder);

    res.json({
      success: true,
      message: 'Image uploaded successfully to Cloudinary',
      data: uploadResult
    });
  } catch (error) {
    console.error('Cloudinary upload error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to upload image to Cloudinary'
    });
  }
});

// @desc    Upload multiple images (Array of Base64 or URLs) to Cloudinary
// @route   POST /api/upload/images
router.post('/images', async (req, res) => {
  try {
    const { images, folder = 'findbooks/books' } = req.body;

    if (!Array.isArray(images) || images.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Pass an array of images in req.body.images'
      });
    }

    const uploadPromises = images.map(img => uploadToCloudinary(img, folder));
    const results = await Promise.all(uploadPromises);

    res.json({
      success: true,
      count: results.length,
      message: 'Images uploaded successfully to Cloudinary',
      data: results
    });
  } catch (error) {
    console.error('Cloudinary batch upload error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to upload images'
    });
  }
});

export default router;
