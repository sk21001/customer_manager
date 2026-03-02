const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
    {
        // Phone number without country code, e.g. "9876543210"
        phone: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
        },
        // Stored hashed refresh tokens (multiple devices)
        refreshTokens: {
            type: [String],
            default: [],
        },
    },
    { timestamps: true }
);

// Method to verify password
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
