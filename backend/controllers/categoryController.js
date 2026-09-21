import Category from '../models/Category.js';
import FilterGroup from '../models/FilterGroup.js';
import FilterOption from '../models/FilterOption.js';

// ==========================================
// CATEGORY CONTROLLERS
// ==========================================

export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    res.json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { name, description, slug } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const generatedSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const newCategory = new Category({
      name: name.trim(),
      slug: generatedSlug,
      description: description?.trim() || ''
    });

    const saved = await newCategory.save();

    res.status(201).json({
      success: true,
      message: 'Category created successfully!',
      data: saved
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { name, description, slug } = req.body;
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (name) category.name = name.trim();
    if (description !== undefined) category.description = description.trim();
    if (slug) category.slug = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    else if (name) category.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const updated = await category.save();
    res.json({ success: true, message: 'Category updated successfully', data: updated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const categoryId = req.params.id;
    // Find associated filter groups to clean up children options
    const groups = await FilterGroup.find({ category_id: categoryId });
    const groupIds = groups.map(g => g._id);

    // Delete child filter options & filter groups
    await FilterOption.deleteMany({ filter_group_id: { $in: groupIds } });
    await FilterGroup.deleteMany({ category_id: categoryId });
    await Category.findByIdAndDelete(categoryId);

    res.json({ success: true, message: 'Category and its filter hierarchy deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// FILTER GROUP CONTROLLERS
// ==========================================

export const getFilterGroups = async (req, res) => {
  try {
    const { category_id } = req.query;
    const query = category_id ? { category_id } : {};
    const groups = await FilterGroup.find(query).populate('category_id', 'name slug').sort({ createdAt: 1 });

    res.json({
      success: true,
      count: groups.length,
      data: groups
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFilterGroupById = async (req, res) => {
  try {
    const group = await FilterGroup.findById(req.params.id).populate('category_id', 'name slug');
    if (!group) {
      return res.status(404).json({ success: false, message: 'Filter Group not found' });
    }
    res.json({ success: true, data: group });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createFilterGroup = async (req, res) => {
  try {
    const { category_id, name, is_required } = req.body;

    if (!category_id || !name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category ID and Filter Group name are required' });
    }

    const group = new FilterGroup({
      category_id,
      name: name.trim(),
      is_required: Boolean(is_required)
    });

    const saved = await group.save();
    const populated = await FilterGroup.findById(saved._id).populate('category_id', 'name');

    res.status(201).json({
      success: true,
      message: 'Filter Group created successfully!',
      data: populated
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateFilterGroup = async (req, res) => {
  try {
    const { name, is_required, category_id } = req.body;
    const group = await FilterGroup.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ success: false, message: 'Filter Group not found' });
    }

    if (name) group.name = name.trim();
    if (is_required !== undefined) group.is_required = Boolean(is_required);
    if (category_id) group.category_id = category_id;

    const updated = await group.save();
    res.json({ success: true, message: 'Filter Group updated successfully', data: updated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteFilterGroup = async (req, res) => {
  try {
    const groupId = req.params.id;
    await FilterOption.deleteMany({ filter_group_id: groupId });
    await FilterGroup.findByIdAndDelete(groupId);

    res.json({ success: true, message: 'Filter Group and its options deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// FILTER OPTION CONTROLLERS
// ==========================================

export const getFilterOptions = async (req, res) => {
  try {
    const { filter_group_id } = req.query;
    const query = filter_group_id ? { filter_group_id } : {};
    const options = await FilterOption.find(query).populate({
      path: 'filter_group_id',
      select: 'name category_id',
      populate: { path: 'category_id', select: 'name' }
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      count: options.length,
      data: options
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFilterOptionById = async (req, res) => {
  try {
    const option = await FilterOption.findById(req.params.id).populate({
      path: 'filter_group_id',
      select: 'name category_id',
      populate: { path: 'category_id', select: 'name' }
    });
    if (!option) {
      return res.status(404).json({ success: false, message: 'Filter Option not found' });
    }
    res.json({ success: true, data: option });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createFilterOption = async (req, res) => {
  try {
    const { filter_group_id, name, slug } = req.body;

    if (!filter_group_id || !name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Filter Group ID and Option name are required' });
    }

    const generatedSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const option = new FilterOption({
      filter_group_id,
      name: name.trim(),
      slug: generatedSlug
    });

    const saved = await option.save();
    res.status(201).json({
      success: true,
      message: 'Filter Option created successfully!',
      data: saved
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateFilterOption = async (req, res) => {
  try {
    const { name, slug, filter_group_id } = req.body;
    const option = await FilterOption.findById(req.params.id);

    if (!option) {
      return res.status(404).json({ success: false, message: 'Filter Option not found' });
    }

    if (name) option.name = name.trim();
    if (slug) option.slug = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    else if (name) option.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (filter_group_id) option.filter_group_id = filter_group_id;

    const updated = await option.save();
    res.json({ success: true, message: 'Filter Option updated successfully', data: updated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteFilterOption = async (req, res) => {
  try {
    await FilterOption.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Filter Option deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// UNIFIED CATEGORY HIERARCHY TREE
// ==========================================

export const getCategoryTree = async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 }).lean();
    const groups = await FilterGroup.find().sort({ createdAt: 1 }).lean();
    const options = await FilterOption.find().sort({ createdAt: 1 }).lean();

    const tree = categories.map(cat => {
      const catGroups = groups
        .filter(g => g.category_id?.toString() === cat._id?.toString())
        .map(g => {
          const groupOptions = options.filter(o => o.filter_group_id?.toString() === g._id?.toString());
          return {
            ...g,
            options: groupOptions
          };
        });

      return {
        ...cat,
        groups: catGroups,
        filterGroups: catGroups
      };
    });

    res.json({
      success: true,
      data: tree
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
