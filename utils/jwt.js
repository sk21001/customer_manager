const jwt = require('jsonwebtoken');

/**
 * Sign a short-lived access token.
 * Payload: { phone }
 */
const signAccessToken = (phone) => {
    return jwt.sign({ phone }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    });
};

/**
 * Sign a long-lived refresh token.
 * Payload: { phone }
 */
const signRefreshToken = (phone) => {
    return jwt.sign({ phone }, process.env.JWT_REFRESH_SECRET, {
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    });
};

/**
 * Verify an access token. Throws if invalid/expired.
 */
const verifyAccessToken = (token) => {
    return jwt.verify(token, process.env.JWT_SECRET);
};

/**
 * Verify a refresh token. Throws if invalid/expired.
 */
const verifyRefreshToken = (token) => {
    return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

module.exports = {
    signAccessToken,
    signRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
};
