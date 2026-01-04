const express = require('express');
const router = express.Router();
const User = require('../models/User');

// POST /api/auth/register (For easy setup)
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role, rollNumber } = req.body;
        // Check if user exists
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: 'User already exists' });

        user = new User({ name, email, password, role, rollNumber });
        await user.save();

        res.json({ msg: 'User registered successfully', user });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

        // Simple password check (plaintext for hackathon)
        if (user.password !== password) return res.status(400).json({ msg: 'Invalid Credentials' });

        // Return user info (Mock token)
        res.json({
            token: 'mock-jwt-token-' + user._id,
            user: {
                id: user._id,
                name: user.name,
                role: user.role,
                rollNumber: user.rollNumber
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
