const { body } = require('express-validator');

const createUserValidation = [
    body('name').notEmpty().withMessage('Name is required').isString().withMessage('Name must be a string').trim(),
    body('email').notEmpty().withMessage('Email is required').isEmail().withMessage('Must be a valid email address').trim(),
    body('password').notEmpty().withMessage('Password is required').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('age').optional({ values: 'falsy' }).isInt({ min: 1, max: 120 }).withMessage('Age must be a whole number between 1 and 120')
];

const updateUserValidation = [
    body('name').optional().notEmpty().withMessage('Name cannot be empty').isString().withMessage('Name must be a string').trim(),
    body('email').optional().isEmail().withMessage('Must be a valid email address').trim(),
    body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('age').optional({ values: 'falsy' }).isInt({ min: 1, max: 120 }).withMessage('Age must be a whole number between 1 and 120')
];

module.exports = {
    createUserValidation,
    updateUserValidation
};
