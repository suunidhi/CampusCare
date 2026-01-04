const fetch = require('node-fetch'); // Need to install node-fetch or use native fetch if node 18+

const BASE_URL = 'http://localhost:3000/api';

async function testFlow() {
    try {
        console.log('1. Registering Student...');
        const studentRes = await fetch(`${BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Test Student', email: 'teststud@nav.com', password: '123', role: 'student' })
        });
        const studentData = await studentRes.json();
        const studentId = studentData.user ? studentData.user._id : null;
        console.log('Student ID:', studentId);

        if (!studentId) {
            // Maybe already exists, try login
            console.log('User maybe exists, logging in...');
            const loginRes = await fetch(`${BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'teststud@nav.com', password: '123' })
            });
            const loginData = await loginRes.json();
            // studentId = loginData.user.id; 
            // Note: login returns .user.id (from my code), check auth.js
        }

        console.log('2. Creating Issue...');
        // Need to simulate formData or just send JSON if my backend supports it? 
        // My backend uses multer .single('photo'). It might expect multipart/form-data.
        // But let's check if it accepts body without file.
        // The code: const { category... } = req.body;
        // Express.urlencoded and json middleware are present.
        // But multer `upload.single('photo')` is used. Use multipart/form-data or boundary.
        // For simplicity, let's use a boundary-less POST or assume multer allows it?
        // Multer populates req.body only if content-type is multipart/form-data.
        // If I send JSON, multer might ignore it or req.body might be empty if multer middleware is active?

        // Actually, let's look at `routes/issues.js`.
        // `router.post('/', upload.single('photo'), async (req, res) => {`
        // If I send JSON, multer might not parse the body correctly if it expects multipart.
        // However, I can create the issue manually via Mongoose in this script if I include the model, 
        // OR I can just skip to step 3 if I can find an existing issue.

        // Let's just getAll issues and pick one.
        console.log('Fetching issues...');
        const issuesRes = await fetch(`${BASE_URL}/issues`);
        const issues = await issuesRes.json();

        if (issues.length === 0) {
            console.log('No issues found. Cannot test approve.');
            return;
        }

        const issueId = issues[0]._id;
        console.log('Testing Approve on Issue:', issueId, 'Current Status:', issues[0].status);

        console.log('3. Approving Issue...');
        const updateRes = await fetch(`${BASE_URL}/issues/${issueId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'Approved', adminNote: 'Test Note' })
        });

        if (updateRes.ok) {
            const updatedIssue = await updateRes.json();
            console.log('SUCCESS: Issue Status is now:', updatedIssue.status);
        } else {
            console.log('FAILED:', updateRes.status, await updateRes.text());
        }

    } catch (err) {
        console.error('Error:', err);
    }
}

testFlow();
