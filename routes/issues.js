const express = require('express');
const router = express.Router();
const Issue = require('../models/Issue');
const multer = require('multer');
const path = require('path');

// Storage for images
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname)) // Append extension
    }
});
const upload = multer({ storage: storage });

// GET /api/issues - Get all issues
router.get('/', async (req, res) => {
    try {
        const issues = await Issue.find().sort({ 'upvotes.length': -1, 'timeline.created': -1 }).populate('student', 'name rollNumber');
        res.json(issues);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// GET /api/issues/my - Get my issues
router.get('/my/:userId', async (req, res) => {
    try {
        const issues = await Issue.find({ student: req.params.userId }).sort({ 'timeline.created': -1 });
        res.json(issues);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// POST /api/issues - Report an issue
router.post('/', upload.single('photo'), async (req, res) => {
    try {
        const { category, priority, block, room, area, lat, lng, description, isAnonymous, studentId } = req.body;

        // Calculate deadlines
        const created = new Date();
        let expectedResolution = new Date();
        let approvalDeadline = new Date();

        // Logic from requirements
        if (category === 'Wi-Fi') {
            approvalDeadline.setDate(created.getDate() + 3); // 3 days
            expectedResolution.setDate(created.getDate() + 5); // 5 days
        } else {
            // Infrastructure and others
            approvalDeadline.setDate(created.getDate() + 6); // 6 days
            expectedResolution.setDate(created.getDate() + 15); // 15 days
        }

        const newIssue = new Issue({
            category,
            priority,
            location: {
                block,
                room,
                area,
                coordinates: { lat, lng }
            },
            description,
            imageUrl: req.file ? '/uploads/' + req.file.filename : null,
            student: studentId,
            isAnonymous: isAnonymous === 'true',
            status: 'Pending',
            timeline: {
                created,
                approved: null, // Set when approved
                expectedResolution
            }
        });

        await newIssue.save();
        res.json(newIssue);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// PATCH /api/issues/:id/upvote
router.patch('/:id/upvote', async (req, res) => {
    try {
        const { userId } = req.body;
        const issue = await Issue.findById(req.params.id);

        if (issue.upvotes.includes(userId)) {
            return res.status(400).json({ msg: 'Already upvoted' });
        }

        issue.upvotes.push(userId);
        await issue.save();
        res.json(issue);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// PATCH /api/issues/:id/status (Admin)
router.patch('/:id/status', async (req, res) => {
    try {
        const { status, adminNote } = req.body;
        const issue = await Issue.findById(req.params.id);

        if (status === 'Approved' && issue.status !== 'Approved') {
            issue.timeline.approved = new Date();
        }
        if (status === 'Solved') {
            issue.timeline.resolved = new Date();
        }

        issue.status = status;
        if (adminNote) issue.adminNote = adminNote;

        await issue.save();
        res.json(issue);
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// DELETE /api/issues/:id
router.delete('/:id', async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });
        await issue.deleteOne();
        res.json({ msg: 'Issue removed' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
