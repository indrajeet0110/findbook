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
  getCategoryTree
} from '../controllers/categoryController.js';

const router = express.Router();

// Category Routes
router.get('/', getCategories);
router.get('/tree', getCategoryTree);
router.get('/:id', getCategoryById);
router.post('/', createCategory);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

// Filter Groups Routes
router.get('/filter-groups', getFilterGroups);
router.get('/filter-groups/:id', getFilterGroupById);
router.post('/filter-groups', createFilterGroup);
router.put('/filter-groups/:id', updateFilterGroup);
router.delete('/filter-groups/:id', deleteFilterGroup);

// Filter Options Routes
router.get('/filter-options', getFilterOptions);
router.get('/filter-options/:id', getFilterOptionById);
router.post('/filter-options', createFilterOption);
router.put('/filter-options/:id', updateFilterOption);
router.delete('/filter-options/:id', deleteFilterOption);

export default router;

