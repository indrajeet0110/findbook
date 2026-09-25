import express from 'express';
import {
  getHubAddress,
  updateHubAddress,
  reverseGeocodeTomTom,
  calculateDistance,
  getAiBatches,
  assignBatch,
  getDriverEodPayouts,
  transferDriverPayout
} from '../controllers/hubController.js';

const router = express.Router();

// Fixed Central Shop Hub Address Endpoints
router.get('/address', getHubAddress);
router.put('/address', updateHubAddress);

// TomTom Geocoding & Distance Calculation Endpoints
router.post('/geocode/reverse', reverseGeocodeTomTom);
router.post('/calculate-distance', calculateDistance);

// AI Roadway Corridor Multi-Stop Batching Endpoints
router.get('/ai-batches', getAiBatches);
router.post('/assign-batch', assignBatch);

// End-of-Day (EOD) Driver Payouts Endpoints
router.get('/eod-payouts', getDriverEodPayouts);
router.post('/eod-payouts/transfer', transferDriverPayout);

export default router;
