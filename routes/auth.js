const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();

const User = require('../models/User');
const {
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken,
} = require('../utils/jwt');
const { protect } = require('../middleware/auth');

// ─────────────────────────────────────────────────────────────
// POST /api/auth/register
// Body: { phone: "9876543210", password: "mypassword" }
// ─────────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
    const { phone, password } = req.body;

    if (!phone || !password || !/^\d{10}$/.test(phone)) {
        return res.status(400).json({ message: 'Enter a valid 10-digit phone number and a password.' });
    }

    try {
        const existingUser = await User.findOne({ phone });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({
            phone,
            password: hashedPassword,
        });
        await user.save();

        res.status(201).json({ message: 'User registered successfully.' });
    } catch (err) {
        console.error('register error:', err);
        res.status(500).json({ message: err.message || 'Failed to register.' });
    }
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/login
// Body: { phone: "9876543210", password: "mypassword" }
// ─────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
    const { phone, password } = req.body;

    if (!phone || !password) {
        return res.status(400).json({ message: 'Phone and password are required.' });
    }

    try {
        const user = await User.findOne({ phone });

        if (!user) {
            return res.status(400).json({ message: 'Invalid phone or password.' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid phone or password.' });
        }

        // Login verified – issue tokens
        const accessToken = signAccessToken(phone);
        const refreshToken = signRefreshToken(phone);
        const refreshTokenHash = await bcrypt.hash(refreshToken, 8);

        user.refreshTokens.push(refreshTokenHash);
        await user.save();

        res.json({ accessToken, refreshToken, phone });
    } catch (err) {
        console.error('login error:', err);
        res.status(500).json({ message: err.message || 'Login failed.' });
    }
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/refresh
// Body: { refreshToken: "..." }
// ─────────────────────────────────────────────────────────────
router.post('/refresh', async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(401).json({ message: 'Refresh token required.' });
    }

    try {
        const decoded = verifyRefreshToken(refreshToken);
        const user = await User.findOne({ phone: decoded.phone });

        if (!user) {
            return res.status(401).json({ message: 'User not found.' });
        }

        // Verify the token is in our stored list
        let tokenFound = false;
        for (const hash of user.refreshTokens) {
            if (await bcrypt.compare(refreshToken, hash)) {
                tokenFound = true;
                break;
            }
        }

        if (!tokenFound) {
            return res.status(401).json({ message: 'Refresh token revoked.' });
        }

        // Rotate: remove old, add new
        user.refreshTokens = user.refreshTokens.filter(
            async (hash) => !(await bcrypt.compare(refreshToken, hash))
        );

        const newAccessToken = signAccessToken(decoded.phone);
        const newRefreshToken = signRefreshToken(decoded.phone);
        const newRefreshHash = await bcrypt.hash(newRefreshToken, 8);

        user.refreshTokens.push(newRefreshHash);
        await user.save();

        res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Refresh token expired. Please login again.' });
        }
        return res.status(401).json({ message: 'Invalid refresh token.' });
    }
});

// ─────────────────────────────────────────────────────────────
// POST /api/auth/logout
// Requires JWT. Body: { refreshToken: "..." }
// ─────────────────────────────────────────────────────────────
router.post('/logout', protect, async (req, res) => {
    const { refreshToken } = req.body;

    try {
        const user = await User.findOne({ phone: req.phone });
        if (user && refreshToken) {
            // Filter out the matching refresh token hash
            const filtered = [];
            for (const hash of user.refreshTokens) {
                const match = await bcrypt.compare(refreshToken, hash);
                if (!match) filtered.push(hash);
            }
            user.refreshTokens = filtered;
            await user.save();
        }
        res.json({ message: 'Logged out successfully.' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
