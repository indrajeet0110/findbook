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

// Hierarchy Tree
router.get('/tree', getCategoryTree);

// Filter Groups Routes (Must precede /:id)
router.get('/filter-groups', getFilterGroups);
router.get('/filter-groups/:id', getFilterGroupById);
router.post('/filter-groups', createFilterGroup);
router.put('/filter-groups/:id', updateFilterGroup);
router.delete('/filter-groups/:id', deleteFilterGroup);

// Filter Options Routes (Must precede /:id)
router.get('/filter-options', getFilterOptions);
router.get('/filter-options/:id', getFilterOptionById);
router.post('/filter-options', createFilterOption);
router.put('/filter-options/:id', updateFilterOption);
router.delete('/filter-options/:id', deleteFilterOption);

// Category Routes
router.get('/', getCategories);
router.get('/:id', getCategoryById);
router.post('/', createCategory);
router.put('/:id', updateCategory);
router.delete('/:id', deleteCategory);

export default router;

