const { body } = require('express-validator');

const validatePhotosField = (value) => {
    let parsed = value;
    if (typeof value === 'string') {
        try {
            parsed = JSON.parse(value);
        } catch {
            throw new Error('Photos must be an array of strings or a valid JSON array');
        }
    }
    if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
        throw new Error('Photos must be an array of image path or URL strings');
    }
    return true;
};

const validateNotPastDate = (value) => {
    const parsedTime = new Date(value).getTime();
    if (Number.isNaN(parsedTime)) {
        throw new Error('publishAt must be a valid ISO 8601 date and time');
    }
    // Allow a small 60s buffer so "publish now" selections do not fail due to latency/seconds
    if (parsedTime < Date.now() - 60_000) {
        throw new Error('Publish date and time cannot be in the past');
    }
    return true;
};

const requireCategoryOrId = (_, { req }) => {
    const hasId = req.body.categoryId !== undefined && req.body.categoryId !== null && req.body.categoryId !== '';
    const hasName = typeof req.body.category === 'string' && req.body.category.trim() !== '';
    if (!hasId && !hasName) {
        throw new Error('Category is required');
    }
    return true;
};

const createEventValidation = [
    body('title')
        .notEmpty().withMessage('Title is required')
        .isString().withMessage('Title must be a string')
        .trim(),
    body('description')
        .optional()
        .isString().withMessage('Description must be a string'),
    body('categoryId')
        .optional({ nullable: true })
        .isInt({ min: 1 }).withMessage('categoryId must be a valid category ID'),
    body('category')
        .custom(requireCategoryOrId)
        .optional()
        .isString().withMessage('Category must be a string')
        .trim(),
    body('photos')
        .optional()
        .custom(validatePhotosField),
    body('publishAt')
        .notEmpty().withMessage('Publish date and time is required')
        .isISO8601().withMessage('publishAt must be a valid ISO 8601 date and time')
        .custom(validateNotPastDate),
    body('isActive')
        .optional()
        .isBoolean().withMessage('isActive must be a boolean')
];

const updateEventValidation = [
    body('title')
        .optional()
        .notEmpty().withMessage('Title cannot be empty')
        .isString().withMessage('Title must be a string')
        .trim(),
    body('description')
        .optional()
        .isString().withMessage('Description must be a string'),
    body('categoryId')
        .optional({ nullable: true })
        .isInt({ min: 1 }).withMessage('categoryId must be a valid category ID'),
    body('category')
        .optional()
        .notEmpty().withMessage('Category cannot be empty')
        .isString().withMessage('Category must be a string')
        .trim(),
    body('photos')
        .optional()
        .custom(validatePhotosField),
    body('publishAt')
        .optional()
        .isISO8601().withMessage('publishAt must be a valid ISO 8601 date and time')
        .custom(validateNotPastDate),
    body('isActive')
        .optional()
        .isBoolean().withMessage('isActive must be a boolean')
];

module.exports = {
    createEventValidation,
    updateEventValidation
};
