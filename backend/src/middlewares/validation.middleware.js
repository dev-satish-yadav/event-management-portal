const { validationResult } = require('express-validator');
const { removeUploadedEventPhoto } = require('./upload.middleware');

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        if (Array.isArray(req.files) && req.files.length > 0) {
            req.files.forEach((file) => removeUploadedEventPhoto(file.filename));
        }
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array()
        });
    }
    next();
};

module.exports = { validate };
