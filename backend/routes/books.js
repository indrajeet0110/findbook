import express from 'express';
import { 
  getBooks, 
  getBookById, 
  createBook, 
  updateBook, 
  deleteBook, 
  getMyListings,
  getBookFilterMappings,
  getBookFilterMappingById,
  createBookFilterMapping,
  deleteBookFilterMapping,
  predictAiBookValuation,
  aiSmartSearch
} from '../controllers/bookController.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { cacheResponse, invalidateCache } from '../utils/cache.js';

const router = express.Router();

// AI Features Endpoints
router.post('/ai-valuation', predictAiBookValuation);
router.get('/ai-search', aiSmartSearch);

// Public routes with in-memory caching
router.get('/', cacheResponse(180, 'books'), getBooks);
router.get('/mappings', cacheResponse(300, 'books'), getBookFilterMappings);
router.get('/mappings/:id', cacheResponse(300, 'books'), getBookFilterMappingById);
router.post('/mappings', invalidateCache('books'), createBookFilterMapping);
router.delete('/mappings/:id', invalidateCache('books'), deleteBookFilterMapping);
router.get('/seller/my-listings', optionalAuth, getMyListings);
router.get('/:id', cacheResponse(180, 'books'), getBookById);

// Book CRUD routes with automatic cache invalidation
router.post('/', optionalAuth, invalidateCache('books'), createBook);
router.put('/:id', optionalAuth, invalidateCache('books'), updateBook);
router.delete('/:id', invalidateCache('books'), deleteBook);

export default router;
