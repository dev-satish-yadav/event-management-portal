const { body } = require('express-validator');

const createCategoryValidation = [
    body('name')
        .notEmpty().withMessage('Category name is required')
        .isString().withMessage('Category name must be a string')
        .trim()
        .isLength({ min: 2, max: 100 }).withMessage('Category name must be between 2 and 100 characters'),
    body('parentId')
        .optional({ nullable: true })
        .custom((value) => {
            if (value === null || value === '') return true;
            const parsed = Number(value);
            if (!Number.isInteger(parsed) || parsed < 1) {
                throw new Error('parentId must be a valid category ID');
            }
            return true;
        }),
    body('isActive')
        .optional()
        .isBoolean().withMessage('isActive must be a boolean')
];

const updateCategoryValidation = [
    body('name')
        .optional()
        .notEmpty().withMessage('Category name cannot be empty')
        .isString().withMessage('Category name must be a string')
        .trim()
        .isLength({ min: 2, max: 100 }).withMessage('Category name must be between 2 and 100 characters'),
    body('parentId')
        .optional({ nullable: true })
        .custom((value) => {
            if (value === null || value === '') return true;
            const parsed = Number(value);
            if (!Number.isInteger(parsed) || parsed < 1) {
                throw new Error('parentId must be a valid category ID');
            }
            return true;
        }),
    body('isActive')
        .optional()
        .isBoolean().withMessage('isActive must be a boolean')
];

module.exports = {
    createCategoryValidation,
    updateCategoryValidation
};
