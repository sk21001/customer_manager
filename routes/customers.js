const express = require('express');
const router = express.Router();
const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');

const Customer = require('../models/Customer');
const { protect } = require('../middleware/auth');

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Multer + Cloudinary storage
const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: 'tailor_measurements',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 80 }],
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

// All customer routes require JWT
router.use(protect);

// ─────────────────────────────────────────────────────────────
// GET /api/customers
// Returns all customers for the logged-in user (sorted by createdAt desc)
// ─────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
    try {
        const customers = await Customer.find({ owner: req.phone }).sort({ createdAt: -1 });
        res.json(customers);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─────────────────────────────────────────────────────────────
// GET /api/customers/search?q=<query>
// Search by name, serial number, or mobile
// ─────────────────────────────────────────────────────────────
router.get('/search', async (req, res) => {
    const query = (req.query.q || '').trim();

    if (!query) {
        return res.json([]);
    }

    try {
        let results;

        // Serial number search (1–5 digits only)
        if (/^\d{1,5}$/.test(query)) {
            const serial = parseInt(query, 10);
            results = await Customer.find({ owner: req.phone, serialNumber: serial });
        }
        // Mobile number search (exactly 10 digits)
        else if (/^\d{10}$/.test(query)) {
            results = await Customer.find({ owner: req.phone, mobile: query });
        }
        // Name search (case-insensitive regex)
        else {
            results = await Customer.find({
                owner: req.phone,
                searchName: { $regex: `^${query.toLowerCase()}`, $options: 'i' },
            }).limit(50);
        }

        res.json(results);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─────────────────────────────────────────────────────────────
// GET /api/customers/next-serial
// Returns the next serial number for this user
// ─────────────────────────────────────────────────────────────
router.get('/next-serial', async (req, res) => {
    try {
        const last = await Customer.findOne({ owner: req.phone }).sort({ serialNumber: -1 });
        const nextSerial = last ? last.serialNumber + 1 : 1;
        res.json({ nextSerial });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─────────────────────────────────────────────────────────────
// GET /api/customers/:id
// ─────────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
    try {
        const customer = await Customer.findOne({ _id: req.params.id, owner: req.phone });
        if (!customer) return res.status(404).json({ message: 'Customer not found.' });
        res.json(customer);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─────────────────────────────────────────────────────────────
// POST /api/customers
// Multipart: name, serialNumber, mobile, image (optional)
// ─────────────────────────────────────────────────────────────
router.post('/', upload.single('image'), async (req, res) => {
    const { name, serialNumber, mobile } = req.body;

    if (!name || !serialNumber) {
        return res.status(400).json({ message: 'Name and serial number are required.' });
    }

    try {
        const customer = await Customer.create({
            owner: req.phone,
            name: name.trim(),
            searchName: name.trim().toLowerCase(),
            serialNumber: parseInt(serialNumber, 10),
            mobile: mobile ? mobile.trim() : '',
            imageUrl: req.file ? req.file.path : null,
            cloudinaryId: req.file ? req.file.filename : null,
        });

        res.status(201).json(customer);
    } catch (err) {
        // Duplicate serial number
        if (err.code === 11000) {
            return res.status(409).json({ message: 'Serial number already exists.' });
        }
        res.status(500).json({ message: err.message });
    }
});

// ─────────────────────────────────────────────────────────────
// PUT /api/customers/:id
// Multipart: name, mobile, image (optional new image)
// ─────────────────────────────────────────────────────────────
router.put('/:id', upload.single('image'), async (req, res) => {
    try {
        const customer = await Customer.findOne({ _id: req.params.id, owner: req.phone });
        if (!customer) return res.status(404).json({ message: 'Customer not found.' });

        const { name, mobile } = req.body;

        if (name) {
            customer.name = name.trim();
            customer.searchName = name.trim().toLowerCase();
        }
        if (mobile !== undefined) {
            customer.mobile = mobile.trim();
        }

        // If a new image is uploaded, delete old Cloudinary image
        if (req.file) {
            if (customer.cloudinaryId) {
                await cloudinary.uploader.destroy(customer.cloudinaryId);
            }
            customer.imageUrl = req.file.path;
            customer.cloudinaryId = req.file.filename;
        }

        await customer.save();
        res.json(customer);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ─────────────────────────────────────────────────────────────
// DELETE /api/customers/:id
// ─────────────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
    try {
        const customer = await Customer.findOne({ _id: req.params.id, owner: req.phone });
        if (!customer) return res.status(404).json({ message: 'Customer not found.' });

        // Delete image from Cloudinary
        if (customer.cloudinaryId) {
            await cloudinary.uploader.destroy(customer.cloudinaryId);
        }

        await customer.deleteOne();
        res.json({ message: 'Customer deleted successfully.' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
