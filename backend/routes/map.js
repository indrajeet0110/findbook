import express from 'express';
import { getTomTomApiKey, getTomTomStaticMapUrl } from '../config/tomtom.js';
import { cacheResponse } from '../utils/cache.js';

const router = express.Router();

// @desc    Get TomTom Map Display configuration & public API key (Cached)
// @route   GET /api/map/config
router.get('/config', cacheResponse(600, 'map'), (req, res) => {
  const apiKey = getTomTomApiKey();
  res.json({
    success: true,
    configured: Boolean(apiKey),
    apiKey: apiKey || '',
    defaultCenter: [72.5714, 23.0225], // Middle point of Ahmedabad, Gujarat
    defaultZoom: 13
  });
});

// @desc    Get TomTom Static Map Display URL or proxy image
// @route   GET /api/map/static
router.get('/static', async (req, res) => {
  try {
    const {
      center = '72.5714,23.0225',
      zoom = 13,
      width = 600,
      height = 400,
      layer = 'basic',
      style = 'main',
      redirect = 'false'
    } = req.query;

    const mapUrl = getTomTomStaticMapUrl({
      center,
      zoom: Number(zoom) || 13,
      width: Number(width) || 600,
      height: Number(height) || 400,
      layer,
      style
    });

    if (redirect === 'true') {
      return res.redirect(mapUrl);
    }

    res.json({
      success: true,
      mapUrl
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
