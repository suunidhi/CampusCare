const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = 3000; // Hardcoded for demo

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads'))); // Serve uploaded images

// Database Connection (Mock or Local)
// For hackathon, we can use a local URI or a cloud one. 
// Using a local fallback if env var is missing.
const MONGO_URI = 'mongodb://127.0.0.1:27017/campuscare';

mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => console.error('❌ MongoDB Connection Error:', err));


// Routes Placeholder
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Auth Routes (Mock)
app.use('/api/auth', require('./routes/auth'));
app.use('/api/issues', require('./routes/issues'));


// Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
