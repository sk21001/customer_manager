const { verifyAccessToken } = require('../utils/jwt');

/**
 * JWT authentication middleware.
 * Expects: Authorization: Bearer <token>
 * Sets req.phone = authenticated user's phone number.
 */
const protect = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Not authorized. No token.' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = verifyAccessToken(token);
        req.phone = decoded.phone;
        next();
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Token expired.' });
        }
        return res.status(401).json({ message: 'Invalid token.' });
    }
};

module.exports = { protect };
