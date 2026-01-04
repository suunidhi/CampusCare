// State
let currentUser = JSON.parse(localStorage.getItem('user'));
if (!currentUser) window.location.href = 'index.html';

const API_URL = '/api/issues';
let pinnedLocation = { lat: null, lng: null };

// Init
document.getElementById('userNameDisplay').innerText = currentUser.name + (currentUser.role === 'admin' ? ' (Admin)' : '');
if (currentUser.role === 'admin') {
    document.getElementById('newReportBtn').classList.add('hidden'); // Admins don't report usually
    document.querySelector('.fab').classList.add('hidden');
    document.getElementById('studentStats').classList.add('hidden');
    document.getElementById('adminStats').classList.remove('hidden');
} else {
    document.getElementById('studentStats').classList.remove('hidden');
    document.getElementById('adminStats').classList.add('hidden');
}

loadDashboard();

// Navigation
function showSection(sectionId, navBtn) {
    document.getElementById('dashboardSection').classList.add('hidden');
    document.getElementById('reportSection').classList.add('hidden');
    document.getElementById('feedSection').classList.add('hidden');

    document.getElementById(sectionId).classList.remove('hidden');

    // Update Nav State
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    if (navBtn) navBtn.classList.add('active');

    if (sectionId === 'dashboardSection') loadDashboard();
    if (sectionId === 'feedSection') loadFeed();
    if (sectionId === 'reportSection') {
        setTimeout(initMap, 200); // Small delay for DOM
    }
}

function logout() {
    localStorage.clear();
    window.location.href = 'index.html';
}

// Map Logic (Leaflet)
let map;
let marker;

function initMap() {
    // BVM Vallabh Vidyanagar Coordinates
    const BVM_LAT = 22.5526;
    const BVM_LNG = 72.9238;

    if (!document.getElementById('map')) return; // Guard

    // Initialize only once
    if (map) return;

    console.log('Initializing Map...');
    map = L.map('map').setView([BVM_LAT, BVM_LNG], 17);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Map Click Event
    map.on('click', function (e) {
        setPin(e.latlng.lat, e.latlng.lng);
    });

    // Invalidate size after modal open (fix grey tiles)
    setTimeout(() => { map.invalidateSize(); }, 500);
}

function setPin(lat, lng) {
    if (marker) map.removeLayer(marker);
    marker = L.marker([lat, lng]).addTo(map);

    pinnedLocation = { lat, lng };
    document.getElementById('locationStatus').innerText = `Selected: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;

    // Mock auto-fill block based on slight random (since no real geofence in demo)
    const blockInputs = ['A', 'B', 'C', 'D', 'E', 'F'];
    document.getElementById('block').value = blockInputs[Math.floor(Math.random() * blockInputs.length)];
}

// Modify showSection to trigger map init
const originalShowSection = showSection; // Preserve
// We will replace showSection entirely to include map init hook


function previewImage(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function (e) {
            document.getElementById('imagePreview').classList.remove('hidden');
            document.getElementById('imagePreview').querySelector('img').src = e.target.result;
        }
        reader.readAsDataURL(input.files[0]);
    }
}

// API Calls
async function loadDashboard() {
    try {
        const res = await fetch(API_URL); // Get all to filter locally for simplicity or separate endpoints
        const issues = await res.json();

        const container = document.getElementById('dashboardFeed');
        container.innerHTML = '';

        // Filter logic
        let myIssues = issues.filter(i => i.student && i.student._id === currentUser.id);
        let pending = currentUser.role === 'admin' ? issues.filter(i => i.status === 'Pending') : myIssues.filter(i => i.status === 'Pending');
        let solved = currentUser.role === 'admin' ? issues.filter(i => i.status === 'Solved') : myIssues.filter(i => i.status === 'Solved');

        // Update Stats
        if (currentUser.role === 'student') {
            document.getElementById('stPending').innerText = pending.length;
            document.getElementById('stSolved').innerText = solved.length;
            renderIssues(myIssues.slice(0, 5), container, false);
        } else {
            document.getElementById('adTotal').innerText = issues.length;
            document.getElementById('adPending').innerText = pending.length;
            renderIssues(issues.slice(0, 10), container, true); // Admin sees all recent
        }

    } catch (err) {
        console.error(err);
    }
}

async function loadFeed() {
    const res = await fetch(API_URL);
    const issues = await res.json();
    const container = document.getElementById('publicFeedGrid');
    renderIssues(issues, container, currentUser.role === 'admin');
}

function renderIssues(issues, container, isAdmin) {
    container.innerHTML = '';
    if (issues.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">No issues found.</p>';
        return;
    }

    issues.forEach(issue => {
        const card = document.createElement('div');
        card.className = 'issue-card';
        const imgUrl = issue.imageUrl || 'https://via.placeholder.com/400x200?text=No+Image';

        // Date calc
        const daysLeft = getDaysLeft(issue.timeline.expectedResolution);

        card.innerHTML = `
            <span class="issue-badge ${getBadgeClass(issue.status)}">${issue.status}</span>
            <img src="${imgUrl}" class="issue-img" alt="Issue">
            <div class="issue-content">
                <div class="issue-header">
                    <div>
                        <h4 class="font-bold text-lg">${issue.category}</h4>
                        <p class="text-xs text-muted"><i class="fa-solid fa-location-dot"></i> ${issue.location.block}-${issue.location.room || ''}</p>
                    </div>
                    ${isAdmin && issue.status === 'Pending' ?
                `<button onclick="updateStatus('${issue._id}', 'Approved')" class="btn btn-primary" style="font-size:0.7rem">Approve</button>` : ''}
                    ${isAdmin && issue.status === 'Approved' ?
                `<button onclick="updateStatus('${issue._id}', 'Solved')" class="btn btn-secondary" style="font-size:0.7rem">Mark Solved</button>` : ''}
                    ${!isAdmin && issue.student && issue.student._id === currentUser.id ?
                `<button onclick="deleteIssue('${issue._id}')" class="btn btn-danger" style="font-size:0.7rem; margin-left: auto;">Delete</button>` : ''}
                </div>
                <p class="text-sm text-gray-700 mb-2 line-clamp-2">${issue.description}</p>
                
                <div class="flex justify-between items-center mt-3">
                     <button onclick="upvote('${issue._id}')" class="upvote-btn ${issue.upvotes.includes(currentUser.id) ? 'active' : ''}">
                        <i class="fa-solid fa-thumbs-up"></i> ${issue.upvotes.length}
                     </button>
                     <div class="text-xs text-right">
                        <div class="${daysLeft < 0 ? 'text-danger' : 'text-info'} font-bold">
                            <i class="fa-regular fa-clock"></i> ${daysLeft < 0 ? 'Overdue' : daysLeft + ' days left'}
                        </div>
                     </div>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

function getBadgeClass(status) {
    if (status === 'Pending') return 'badge-pending';
    if (status === 'Solved') return 'badge-solved';
    return 'badge-approved';
}

function getDaysLeft(dueDate) {
    const diff = new Date(dueDate) - new Date();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// Form Submit
document.getElementById('reportForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(); // Multipart for file
    formData.append('category', document.getElementById('category').value);
    formData.append('priority', document.querySelector('input[name="priority"]:checked').value);
    formData.append('block', document.getElementById('block').value);
    formData.append('room', document.getElementById('room').value);
    formData.append('area', document.getElementById('area').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('isAnonymous', document.getElementById('isAnonymous').checked);
    formData.append('studentId', currentUser.id);
    formData.append('lat', pinnedLocation.lat || 0);
    formData.append('lng', pinnedLocation.lng || 0);

    const file = document.getElementById('photoInput').files[0];
    if (file) formData.append('photo', file);

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            body: formData
        });
        if (res.ok) {
            alert('Issue Reported Successfully!');
            document.getElementById('reportForm').reset();
            showSection('dashboardSection');
        } else {
            alert('Error reporting issue');
        }
    } catch (err) {
        console.error(err);
    }
});

// Make functions global for onclick access
window.updateStatus = async function (id, status) {
    if (!confirm(`Mark this issue as ${status}?`)) return;
    try {
        console.log(`Updating status for ${id} to ${status}`);
        const res = await fetch(`${API_URL}/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });

        if (res.ok) {
            alert('Status Updated!');
            await loadDashboard(); // Refresh
            await loadFeed();
        } else {
            const err = await res.text();
            alert('Failed to update status: ' + err);
        }
    } catch (err) {
        console.error(err);
        alert('Network or Server Error: ' + err.message);
    }
};

window.upvote = async function (id) {
    try {
        const res = await fetch(`${API_URL}/${id}/upvote`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id })
        });
        const data = await res.json();
        if (data.msg) alert(data.msg);
        else {
            // Refresh
            if (!document.getElementById('feedSection').classList.contains('hidden')) loadFeed();
            else loadDashboard();
        }
    } catch (err) {
        console.error(err);
        alert('Error upvoting');
    }
};

window.deleteIssue = async function (id) {
    if (!confirm('Are you sure you want to delete this issue? This cannot be undone.')) return;
    try {
        const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        if (res.ok) {
            alert('Issue Deleted');
            loadDashboard();
            if (!document.getElementById('feedSection').classList.contains('hidden')) loadFeed();
        } else {
            alert('Failed to delete');
        }
    } catch (err) {
        console.error(err);
        alert('Server Error');
    }
};
