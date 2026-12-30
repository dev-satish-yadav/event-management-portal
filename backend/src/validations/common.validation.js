const { body, param, query } = require('express-validator');

const paginationValidation = [
    query('page')
        .optional()
        .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1 }).withMessage('Limit must be a positive integer'),
    query('sort')
        .optional()
        .isString().withMessage('Sort parameter must be a string'),
    query('sort_type')
        .optional()
        .isIn(['asc', 'desc']).withMessage('Sort type must be either asc or desc')
];

const loginValidation = [
    body('email')
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Must be a valid email address')
        .trim(),
    body('password')
        .notEmpty().withMessage('Password is required')
        .isString().withMessage('Password must be a string')
];

const idParamValidation = [
    param('id')
        .isInt({ min: 1 }).withMessage('Invalid ID parameter; must be a positive integer')
];

module.exports = {
    paginationValidation,
    loginValidation,
    idParamValidation
};
