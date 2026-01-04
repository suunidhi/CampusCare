const mongoose = require('mongoose');

const IssueSchema = new mongoose.Schema({
    category: {
        type: String,
        enum: ['Infrastructure', 'Wi-Fi', 'Classroom', 'Laboratory', 'Washroom', 'Other'],
        required: true
    },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    status: { type: String, enum: ['Pending', 'Approved', 'In Progress', 'Solved'], default: 'Pending' },

    // Location Details
    location: {
        block: { type: String, required: true }, // A-H
        room: { type: String }, // e.g., A105
        area: { type: String }, // Specific area
        coordinates: {
            lat: Number,
            lng: Number
        }
    },

    description: { type: String, required: true },
    imageUrl: { type: String }, // Path to uploaded image

    // User Info
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isAnonymous: { type: Boolean, default: false },

    // Tracking
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    timeline: {
        created: { type: Date, default: Date.now },
        approved: Date,
        expectedResolution: Date,
        resolved: Date
    },

    adminNote: String
});

module.exports = mongoose.model('Issue', IssueSchema);
