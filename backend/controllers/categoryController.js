import Category from '../models/Category.js';
import Subcategory from '../models/Subcategory.js';
import FilterOption from '../models/FilterOption.js';

// ==========================================
// CATEGORY CONTROLLERS
// ==========================================

export const getCategories = async (req, res) => {
  try {
    const { parent_id, level, is_active } = req.query;
    let query = {};

    if (level !== undefined) {
      query.level = Number(level);
    }

    if (parent_id !== undefined) {
      if (parent_id === 'null' || parent_id === '') {
        query.parent_id = null;
      } else {
        query.parent_id = parent_id;
      }
    }

    if (is_active !== undefined) {
      query.is_active = is_active === 'true';
    }

    const categories = await Category.find(query)
      .populate('parent_id', 'name slug level')
      .sort({ order: 1, name: 1, createdAt: -1 });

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
    const category = await Category.findById(req.params.id).populate('parent_id', 'name slug level');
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
    const {
      name,
      description,
      slug,
      parent_id,
      level,
      order,
      is_active,
      icon,
      image_url
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const generatedSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    let calculatedLevel = level ? Number(level) : 1;
    let validParentId = null;

    if (parent_id && parent_id !== 'null' && parent_id !== '') {
      validParentId = parent_id;
      if (!level) {
        const parentCat = await Category.findById(parent_id);
        if (parentCat) {
          calculatedLevel = Math.min((parentCat.level || 1) + 1, 3);
        }
      }
    }

    const newCategory = new Category({
      name: name.trim(),
      slug: generatedSlug,
      description: description?.trim() || '',
      parent_id: validParentId,
      level: calculatedLevel,
      order: order !== undefined ? Number(order) : 0,
      is_active: is_active !== undefined ? Boolean(is_active) : true,
      icon: icon?.trim() || 'BookOpen',
      image_url: image_url?.trim() || ''
    });

    const saved = await newCategory.save();
    const populated = await Category.findById(saved._id).populate('parent_id', 'name slug level');

    res.status(201).json({
      success: true,
      message: 'Category created successfully!',
      data: populated
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const {
      name,
      description,
      slug,
      parent_id,
      level,
      order,
      is_active,
      icon,
      image_url
    } = req.body;

    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (name) category.name = name.trim();
    if (description !== undefined) category.description = description.trim();
    if (slug) category.slug = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    else if (name && !category.slug) category.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    if (parent_id !== undefined) {
      category.parent_id = (parent_id === 'null' || parent_id === '' || !parent_id) ? null : parent_id;
    }
    if (level !== undefined) category.level = Number(level);
    if (order !== undefined) category.order = Number(order);
    if (is_active !== undefined) category.is_active = Boolean(is_active);
    if (icon !== undefined) category.icon = icon.trim();
    if (image_url !== undefined) category.image_url = image_url.trim();

    const updated = await category.save();
    const populated = await Category.findById(updated._id).populate('parent_id', 'name slug level');

    res.json({ success: true, message: 'Category updated successfully', data: populated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const categoryId = req.params.id;

    // Find associated subcategories to clean up child options
    const subs = await Subcategory.find({ category_id: categoryId });
    const subIds = subs.map(s => s._id);

    // Delete child filter options & subcategories
    await FilterOption.deleteMany({
      $or: [
        { subcategory_id: { $in: subIds } },
        { filter_group_id: { $in: subIds } }
      ]
    });
    await Subcategory.deleteMany({ category_id: categoryId });

    // Also update any child categories pointing to this as parent to null
    await Category.updateMany({ parent_id: categoryId }, { parent_id: null, level: 1 });

    await Category.findByIdAndDelete(categoryId);

    res.json({ success: true, message: 'Category and its subcategory hierarchy deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// SUBCATEGORY CONTROLLERS (formerly FilterGroup)
// ==========================================

export const getSubcategories = async (req, res) => {
  try {
    const { category_id } = req.query;
    const query = category_id ? { category_id } : {};
    const subcategories = await Subcategory.find(query)
      .populate('category_id', 'name slug level parent_id')
      .sort({ order: 1, createdAt: 1 });

    res.json({
      success: true,
      count: subcategories.length,
      data: subcategories
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSubcategoryById = async (req, res) => {
  try {
    const sub = await Subcategory.findById(req.params.id).populate('category_id', 'name slug level parent_id');
    if (!sub) {
      return res.status(404).json({ success: false, message: 'Subcategory not found' });
    }
    res.json({ success: true, data: sub });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createSubcategory = async (req, res) => {
  try {
    const { category_id, name, is_required, order, slug } = req.body;

    if (!category_id || !name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category ID and Subcategory name are required' });
    }

    const generatedSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const subcategory = new Subcategory({
      category_id,
      name: name.trim(),
      slug: generatedSlug,
      is_required: Boolean(is_required),
      order: order !== undefined ? Number(order) : 0
    });

    const saved = await subcategory.save();
    const populated = await Subcategory.findById(saved._id).populate('category_id', 'name');

    res.status(201).json({
      success: true,
      message: 'Subcategory created successfully!',
      data: populated
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const updateSubcategory = async (req, res) => {
  try {
    const { name, is_required, category_id, order, slug } = req.body;
    const subcategory = await Subcategory.findById(req.params.id);

    if (!subcategory) {
      return res.status(404).json({ success: false, message: 'Subcategory not found' });
    }

    if (name) subcategory.name = name.trim();
    if (slug) subcategory.slug = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (is_required !== undefined) subcategory.is_required = Boolean(is_required);
    if (category_id) subcategory.category_id = category_id;
    if (order !== undefined) subcategory.order = Number(order);

    const updated = await subcategory.save();
    res.json({ success: true, message: 'Subcategory updated successfully', data: updated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteSubcategory = async (req, res) => {
  try {
    const subId = req.params.id;
    await FilterOption.deleteMany({
      $or: [
        { subcategory_id: subId },
        { filter_group_id: subId }
      ]
    });
    await Subcategory.findByIdAndDelete(subId);

    res.json({ success: true, message: 'Subcategory and its options deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Aliases for backward compatibility
export const getFilterGroups = getSubcategories;
export const getFilterGroupById = getSubcategoryById;
export const createFilterGroup = createSubcategory;
export const updateFilterGroup = updateSubcategory;
export const deleteFilterGroup = deleteSubcategory;

// ==========================================
// FILTER OPTION CONTROLLERS
// ==========================================

export const getFilterOptions = async (req, res) => {
  try {
    const targetId = req.query.subcategory_id || req.query.filter_group_id;
    const query = targetId ? {
      $or: [
        { subcategory_id: targetId },
        { filter_group_id: targetId }
      ]
    } : {};

    const options = await FilterOption.find(query).populate({
      path: 'subcategory_id',
      select: 'name category_id order',
      populate: { path: 'category_id', select: 'name' }
    }).sort({ order: 1, createdAt: 1 });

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
      path: 'subcategory_id',
      select: 'name category_id order',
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
    const parentSubId = req.body.subcategory_id || req.body.filter_group_id;
    const { name, slug, order } = req.body;

    if (!parentSubId || !name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Subcategory ID and Option name are required' });
    }

    const generatedSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const option = new FilterOption({
      subcategory_id: parentSubId,
      filter_group_id: parentSubId,
      name: name.trim(),
      slug: generatedSlug,
      order: order !== undefined ? Number(order) : 0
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
    const { name, slug, subcategory_id, filter_group_id, order } = req.body;
    const option = await FilterOption.findById(req.params.id);

    if (!option) {
      return res.status(404).json({ success: false, message: 'Filter Option not found' });
    }

    const parentSubId = subcategory_id || filter_group_id;

    if (name) option.name = name.trim();
    if (slug) option.slug = slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    else if (name) option.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (parentSubId) {
      option.subcategory_id = parentSubId;
      option.filter_group_id = parentSubId;
    }
    if (order !== undefined) option.order = Number(order);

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
// UNIFIED CATEGORY & SUBCATEGORY HIERARCHY TREE
// ==========================================

export const getCategoryTree = async (req, res) => {
  try {
    const filter = (req.query.all === 'true' || req.query.include_inactive === 'true') ? {} : { is_active: true };
    const categories = await Category.find(filter)
      .populate('parent_id', 'name slug level')
      .sort({ order: 1, name: 1 })
      .lean();
    const subcategories = await Subcategory.find().sort({ order: 1, createdAt: 1 }).lean();
    const options = await FilterOption.find().sort({ order: 1, createdAt: 1 }).lean();

    const tree = categories.map(cat => {
      const catSubcategories = subcategories
        .filter(s => s.category_id?.toString() === cat._id?.toString())
        .map(s => {
          const subOptions = options.filter(o =>
            (o.subcategory_id?.toString() === s._id?.toString()) ||
            (o.filter_group_id?.toString() === s._id?.toString())
          );
          return {
            ...s,
            options: subOptions,
            filterOptions: subOptions
          };
        });

      return {
        ...cat,
        subcategories: catSubcategories,
        groups: catSubcategories,
        filterGroups: catSubcategories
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

// ==========================================
// 3-TIER MEGA-MENU TREE CONTROLLER
// ==========================================

export const getMegaMenuTree = async (req, res) => {
  try {
    const allCategories = await Category.find({ is_active: true })
      .sort({ order: 1, name: 1 })
      .lean();

    const level1 = allCategories.filter(c => !c.parent_id || c.level === 1);
    const level2 = allCategories.filter(c => c.level === 2);
    const level3 = allCategories.filter(c => c.level === 3);

    const megaMenuTree = level1.map(root => {
      const subcategories = level2
        .filter(sub => String(sub.parent_id) === String(root._id))
        .map(sub => {
          const leafItems = level3.filter(leaf => String(leaf.parent_id) === String(sub._id));
          return {
            ...sub,
            leafItems,
            items: leafItems
          };
        });

      return {
        ...root,
        subcategories,
        children: subcategories
      };
    });

    res.json({
      success: true,
      count: megaMenuTree.length,
      data: megaMenuTree
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
