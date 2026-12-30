const getJwtSecret = () => process.env.JWT_SECRET || 'management-portal-dev-jwt-secret';
const getJwtExpiresIn = () => process.env.JWT_EXPIRES_IN || '1d';

module.exports = {
    getJwtSecret,
    getJwtExpiresIn
};
