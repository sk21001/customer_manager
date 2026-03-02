const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
    {
        // Owner: the tailor's phone number (links to User.phone)
        owner: {
            type: String,
            required: true,
            index: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        // Lowercase version of name for case-insensitive search
        searchName: {
            type: String,
            required: true,
            lowercase: true,
        },
        serialNumber: {
            type: Number,
            required: true,
        },
        mobile: {
            type: String,
            trim: true,
            default: '',
        },
        // Cloudinary image URL
        imageUrl: {
            type: String,
            default: null,
        },
        // Cloudinary public_id for deletion
        cloudinaryId: {
            type: String,
            default: null,
        },
    },
    { timestamps: true }
);

// Compound unique index: serial number is unique per owner
customerSchema.index({ owner: 1, serialNumber: 1 }, { unique: true });

module.exports = mongoose.model('Customer', customerSchema);
