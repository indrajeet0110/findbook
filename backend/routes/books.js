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
  deleteBookFilterMapping
} from '../controllers/bookController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/', getBooks);
router.get('/mappings', getBookFilterMappings);
router.get('/mappings/:id', getBookFilterMappingById);
router.post('/mappings', createBookFilterMapping);
router.delete('/mappings/:id', deleteBookFilterMapping);
router.get('/seller/my-listings', protect, getMyListings);
router.get('/:id', getBookById);

// Book CRUD routes
router.post('/', createBook);
router.put('/:id', updateBook);
router.delete('/:id', deleteBook);

export default router;
