const fs = require('fs');
const path = require('path');
const multer = require('multer');

const EVENT_UPLOAD_DIR = path.join(__dirname, '../../uploads/events');
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB per photo
const MAX_PHOTOS_COUNT = 10;

const ensureUploadDir = () => {
    if (!fs.existsSync(EVENT_UPLOAD_DIR)) {
        fs.mkdirSync(EVENT_UPLOAD_DIR, { recursive: true });
    }
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        ensureUploadDir();
        cb(null, EVENT_UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `event-${uniqueSuffix}${ext}`);
    }
});

const fileFilter = (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        return cb(null, true);
    }
    cb(new Error('Only image files (jpeg, png, webp, gif) are allowed'));
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: MAX_FILE_SIZE_BYTES,
        files: MAX_PHOTOS_COUNT
    }
});

const handleEventPhotosUpload = (req, res, next) => {
    upload.array('photos', MAX_PHOTOS_COUNT)(req, res, (err) => {
        if (err) {
            return res.status(400).json({
                success: false,
                message: err.message || 'Photo upload failed'
            });
        }
        next();
    });
};

const extractLocalEventFilename = (photoRef) => {
    if (typeof photoRef !== 'string') return '';
    const trimmed = photoRef.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) {
        try {
            const parsed = new URL(trimmed);
            if (!parsed.pathname.includes('/uploads/events/')) {
                return '';
            }
            return path.basename(parsed.pathname);
        } catch {
            return '';
        }
    }
    return path.basename(trimmed);
};

const removeUploadedEventPhoto = (photoRef) => {
    const fileName = extractLocalEventFilename(photoRef);
    if (!fileName || fileName === '.' || fileName === '..') {
        return;
    }
    const fullPath = path.join(EVENT_UPLOAD_DIR, fileName);
    if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
    }
};

module.exports = {
    handleEventPhotosUpload,
    removeUploadedEventPhoto,
    EVENT_UPLOAD_DIR,
    MAX_PHOTOS_COUNT
};
