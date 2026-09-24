import express from 'express';
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getFilterGroups,
  getFilterGroupById,
  createFilterGroup,
  updateFilterGroup,
  deleteFilterGroup,
  getFilterOptions,
  getFilterOptionById,
  createFilterOption,
  updateFilterOption,
  deleteFilterOption,
  getCategoryTree,
  getMegaMenuTree
} from '../controllers/categoryController.js';
import { cacheResponse, invalidateCache } from '../utils/cache.js';

const router = express.Router();

// 3-Tier Mega-Menu Hierarchy Tree (Cached for 10 minutes)
router.get('/mega-menu', cacheResponse(600, 'categories'), getMegaMenuTree);

// Unified Hierarchy Tree with Filter Groups (Cached for 10 minutes)
router.get('/tree', cacheResponse(600, 'categories'), getCategoryTree);

// Filter Groups Routes (Must precede /:id)
router.get('/filter-groups', cacheResponse(600, 'categories'), getFilterGroups);
router.get('/filter-groups/:id', cacheResponse(600, 'categories'), getFilterGroupById);
router.post('/filter-groups', invalidateCache('categories'), createFilterGroup);
router.put('/filter-groups/:id', invalidateCache('categories'), updateFilterGroup);
router.delete('/filter-groups/:id', invalidateCache('categories'), deleteFilterGroup);

// Filter Options Routes (Must precede /:id)
router.get('/filter-options', cacheResponse(600, 'categories'), getFilterOptions);
router.get('/filter-options/:id', cacheResponse(600, 'categories'), getFilterOptionById);
router.post('/filter-options', invalidateCache('categories'), createFilterOption);
router.put('/filter-options/:id', invalidateCache('categories'), updateFilterOption);
router.delete('/filter-options/:id', invalidateCache('categories'), deleteFilterOption);

// Category Routes
router.get('/', cacheResponse(600, 'categories'), getCategories);
router.get('/:id', cacheResponse(600, 'categories'), getCategoryById);
router.post('/', invalidateCache('categories'), createCategory);
router.put('/:id', invalidateCache('categories'), updateCategory);
router.delete('/:id', invalidateCache('categories'), deleteCategory);

export default router;
