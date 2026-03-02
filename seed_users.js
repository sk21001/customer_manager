require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const usersToSeed = [
    { phone: '9245119561', password: '16091974' },
    { phone: '8122889561', password: 'password456' }
];

async function seedUsers() {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tailor_app');
        console.log('Connected to MongoDB');

        for (const userData of usersToSeed) {
            const existingUser = await User.findOne({ phone: userData.phone });

            if (existingUser) {
                console.log(`User with phone ${userData.phone} already exists. Updating password...`);
                existingUser.password = await bcrypt.hash(userData.password, 10);
                await existingUser.save();
                console.log(`Password updated for ${userData.phone}`);
            } else {
                console.log(`Creating user with phone ${userData.phone}...`);
                const hashedPassword = await bcrypt.hash(userData.password, 10);
                const user = new User({
                    phone: userData.phone,
                    password: hashedPassword,
                });
                await user.save();
                console.log(`User ${userData.phone} created successfully.`);
            }
        }

        console.log('Seeding completed.');
    } catch (error) {
        console.error('Error seeding users:', error);
    } finally {
        await mongoose.disconnect();
        console.log('Disconnected from MongoDB');
        process.exit(0);
    }
}

seedUsers();
