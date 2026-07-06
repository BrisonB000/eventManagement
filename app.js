// College Event Cloud - Logic, Firebase Sync & Authentication Control Center

// --- FIREBASE CONFIGURATION ---
// Paste your Firebase Web Config credentials here. 
// If left as default, the app automatically runs in Simulated Cloud Mode (using LocalStorage).
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

let db = null;
let isFirebaseMode = false;

// Initialize Firebase if credentials are set
try {
    if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY") {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        isFirebaseMode = true;
        console.log("Firebase Database Connection: Securely Linked.");
    } else {
        console.log("Firebase Credentials not configured. Defaulting to Simulated Cloud Mode (LocalStorage).");
    }
} catch (error) {
    console.error("Firebase Initialization Failure:", error);
}

// --- SEED SEEDS FOR LOCAL STORAGE FALLBACK & INITIAL DB STATES ---
const DEFAULT_COLLEGES = [
    { name: "MIT (Tech & AI)", key: "mit", adminUser: "admin_mit", adminPass: "mitpass", approved: true, icon: "fa-atom" },
    { name: "Stanford (Business & Tech)", key: "stanford", adminUser: "admin_stan", adminPass: "stanpass", approved: true, icon: "fa-graduation-cap" },
    { name: "Caltech (Space & Science)", key: "caltech", adminUser: "admin_cal", adminPass: "calpass", approved: true, icon: "fa-rocket" },
    { name: "Harvard (Law & Humanities)", key: "harvard", adminUser: "admin_har", adminPass: "harpass", approved: true, icon: "fa-scale-balanced" }
];

const DEFAULT_EVENTS = [
    {
        id: "evt-mit-1",
        title: "AstroPhysics Hackathon & AI Lab",
        category: "Technical",
        date: "2026-10-15T09:00",
        venue: "MIT Building 10-250 (Infinite Corridor)",
        capacity: 250,
        ticketPrice: 0,
        description: "Join fellow space enthusiasts and programmers in crunching telemetry data from the James Webb Space Telescope. Build predictive algorithms for solar flares using our cloud clusters.",
        collegeKey: "mit",
        registeredCount: 142
    },
    {
        id: "evt-mit-2",
        title: "Future of Quantum Networks",
        category: "Workshop",
        date: "2026-11-02T14:30",
        venue: "Kresge Auditorium",
        capacity: 100,
        ticketPrice: 15,
        description: "A deep dive workshop on building distributed quantum encryption servers on the cloud. Led by visiting researchers from CERN.",
        collegeKey: "mit",
        registeredCount: 64
    },
    {
        id: "evt-stanford-1",
        title: "Silicon Valley Tech Venture Summit",
        category: "Cultural",
        date: "2026-09-20T10:00",
        venue: "Memorial Auditorium, Stanford",
        capacity: 500,
        ticketPrice: 50,
        description: "A premier networking symposium. Pitch your cloud solutions, smart systems, and AI models directly to prominent venture capitalists and tech directors.",
        collegeKey: "stanford",
        registeredCount: 312
    },
    {
        id: "evt-stanford-2",
        title: "Stanford Robotics Arena Showcase",
        category: "Technical",
        date: "2026-10-29T18:00",
        venue: "Maples Pavilion",
        capacity: 350,
        ticketPrice: 0,
        description: "See next-generation autonomous drones, quadruped robots, and remote surgical arm platforms battle it out in navigate-the-maze challenges.",
        collegeKey: "stanford",
        registeredCount: 220
    },
    {
        id: "evt-caltech-1",
        title: "Robotics & Lunar Lander Seminar",
        category: "Technical",
        date: "2026-11-12T11:00",
        venue: "Beckman Auditorium, Caltech",
        capacity: 150,
        ticketPrice: 0,
        description: "Joint lecture with NASA Jet Propulsion Laboratory (JPL) engineering leads detailing navigation telemetry coding on low-powered rover systems.",
        collegeKey: "caltech",
        registeredCount: 95
    },
    {
        id: "evt-caltech-2",
        title: "Caltech Inter-Campus Chess Cyber-Match",
        category: "Sports",
        date: "2026-10-05T15:00",
        venue: "Winnett Student Center",
        capacity: 80,
        ticketPrice: 5,
        description: "A rapid-chess tournament integrated with neural interface tracking overlays. Spectator entry is free, contestants register here.",
        collegeKey: "caltech",
        registeredCount: 42
    },
    {
        id: "evt-harvard-1",
        title: "AI Regulation & Global Cyber Law Panel",
        category: "Workshop",
        date: "2026-09-25T13:00",
        venue: "Harvard Law School, Austin Hall",
        capacity: 300,
        ticketPrice: 20,
        description: "Exploring the boundary of artificial intelligence accountability, data sovereignty in global cloud computing platforms, and compliance frameworks.",
        collegeKey: "harvard",
        registeredCount: 180
    }
];

const DEFAULT_REGISTRATIONS = [
    {
        id: "reg-1",
        studentName: "John Miller",
        studentEmail: "jmiller@mit.edu",
        eventId: "evt-mit-1",
        ticketId: "CEC-MIT-6182",
        registrationDate: "2026-06-18T10:14",
        status: "Confirmed"
    },
    {
        id: "reg-2",
        studentName: "Clara Vance",
        studentEmail: "cvance@stanford.edu",
        eventId: "evt-stanford-1",
        ticketId: "CEC-STA-4912",
        registrationDate: "2026-06-19T14:22",
        status: "Confirmed"
    },
    {
        id: "reg-3",
        studentName: "Ethan Hunt",
        studentEmail: "ehunt@caltech.edu",
        eventId: "evt-caltech-1",
        ticketId: "CEC-CAL-9915",
        registrationDate: "2026-06-20T08:05",
        status: "Confirmed"
    },
    {
        id: "reg-4",
        studentName: "Sarah Connor",
        studentEmail: "sconnor@harvard.edu",
        eventId: "evt-harvard-1",
        ticketId: "CEC-HAR-7203",
        registrationDate: "2026-06-20T11:45",
        status: "Confirmed"
    }
];

// --- DATABASE SERVICE INTERFACE (ASYNC WRAPPER) ---
const dbService = {
    async getColleges() {
        if (isFirebaseMode) {
            const snap = await db.collection("colleges").get();
            let colleges = [];
            snap.forEach(doc => colleges.push(doc.data()));
            if (colleges.length === 0) {
                // Auto seed Firestore if empty
                for (const col of DEFAULT_COLLEGES) {
                    await db.collection("colleges").doc(col.key).set(col);
                    colleges.push(col);
                }
            }
            return colleges;
        } else {
            if (!localStorage.getItem("cec_colleges")) {
                localStorage.setItem("cec_colleges", JSON.stringify(DEFAULT_COLLEGES));
            }
            return JSON.parse(localStorage.getItem("cec_colleges"));
        }
    },

    async saveCollege(college) {
        if (isFirebaseMode) {
            await db.collection("colleges").doc(college.key).set(college);
        } else {
            const colleges = await this.getColleges();
            const index = colleges.findIndex(c => c.key === college.key);
            if (index !== -1) {
                colleges[index] = college;
            } else {
                colleges.push(college);
            }
            localStorage.setItem("cec_colleges", JSON.stringify(colleges));
        }
    },

    async getEvents() {
        if (isFirebaseMode) {
            const snap = await db.collection("events").get();
            let evts = [];
            snap.forEach(doc => evts.push(doc.data()));
            if (evts.length === 0) {
                // Auto seed Firestore
                for (const e of DEFAULT_EVENTS) {
                    await db.collection("events").doc(e.id).set(e);
                    evts.push(e);
                }
            }
            return evts;
        } else {
            if (!localStorage.getItem("cec_events")) {
                localStorage.setItem("cec_events", JSON.stringify(DEFAULT_EVENTS));
            }
            return JSON.parse(localStorage.getItem("cec_events"));
        }
    },

    async saveEvent(evt) {
        if (isFirebaseMode) {
            await db.collection("events").doc(evt.id).set(evt);
        } else {
            const evts = await this.getEvents();
            const index = evts.findIndex(e => e.id === evt.id);
            if (index !== -1) {
                evts[index] = evt;
            } else {
                evts.push(evt);
            }
            localStorage.setItem("cec_events", JSON.stringify(evts));
        }
    },

    async deleteEvent(eventId) {
        if (isFirebaseMode) {
            await db.collection("events").doc(eventId).delete();
            // Delete associated registrations
            const snap = await db.collection("registrations").where("eventId", "==", eventId).get();
            const batch = db.batch();
            snap.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
        } else {
            let evts = await this.getEvents();
            evts = evts.filter(e => e.id !== eventId);
            localStorage.setItem("cec_events", JSON.stringify(evts));

            let regs = await this.getRegistrations();
            regs = regs.filter(r => r.eventId !== eventId);
            localStorage.setItem("cec_registrations", JSON.stringify(regs));
        }
    },

    async getRegistrations() {
        if (isFirebaseMode) {
            const snap = await db.collection("registrations").get();
            let regs = [];
            snap.forEach(doc => regs.push(doc.data()));
            if (regs.length === 0) {
                // Seed Firestore
                for (const r of DEFAULT_REGISTRATIONS) {
                    await db.collection("registrations").doc(r.id).set(r);
                    regs.push(r);
                }
            }
            return regs;
        } else {
            if (!localStorage.getItem("cec_registrations")) {
                localStorage.setItem("cec_registrations", JSON.stringify(DEFAULT_REGISTRATIONS));
            }
            return JSON.parse(localStorage.getItem("cec_registrations"));
        }
    },

    async saveRegistration(reg) {
        if (isFirebaseMode) {
            await db.collection("registrations").doc(reg.id).set(reg);
        } else {
            const regs = await this.getRegistrations();
            regs.push(reg);
            localStorage.setItem("cec_registrations", JSON.stringify(regs));
        }
    }
};

// --- INITIAL CONSOLE STATE ---
let state = {
    colleges: [],
    events: [],
    registrations: [],
    activeView: "view-home",
    session: null, // { type: "college"|"super", key: "mit"|null, username: "admin" }
    selectedRegisterEvent: null
};

// --- INITIALIZER ---
async function initSystem() {
    // Determine database connectivity label
    const dbDot = document.getElementById("db-status-dot");
    const dbLbl = document.getElementById("db-status-label");
    if (isFirebaseMode) {
        dbDot.className = "status-dot pulsing dot-green";
        dbLbl.textContent = "Live Cloud Synced";
    } else {
        dbDot.className = "status-dot pulsing dot-amber";
        dbLbl.textContent = "Simulated Cloud Mode";
    }

    // Load active session from sessionStorage
    const savedSession = sessionStorage.getItem("cec_session");
    if (savedSession) {
        state.session = JSON.parse(savedSession);
    }

    // Fetch database references
    await syncDatabaseState();

    // Register Event Listeners
    setupNavigation();
    setupAuthListeners();
    setupEventHandlers();
    
    // Renders
    renderGlobalStats();
    renderLiveFeed();
    renderEventExplorer();
    renderAdminLayout();

    // Periodic simulation
    setInterval(tickLiveFeed, 8000);
}

async function syncDatabaseState() {
    state.colleges = await dbService.getColleges();
    state.events = await dbService.getEvents();
    state.registrations = await dbService.getRegistrations();
}

// --- NAVIGATION SYSTEM ---
function setupNavigation() {
    const navItems = document.querySelectorAll(".nav-item");
    navItems.forEach(item => {
        item.addEventListener("click", (e) => {
            const targetView = item.getAttribute("data-target");
            switchView(targetView);
        });
    });

    document.getElementById("hero-btn-explore").addEventListener("click", () => switchView("view-explorer"));
    document.getElementById("hero-btn-admin").addEventListener("click", () => switchView("view-admin"));
    document.getElementById("nav-logo-btn").addEventListener("click", (e) => {
        e.preventDefault();
        switchView("view-home");
    });
    document.getElementById("btn-quick-login").addEventListener("click", () => {
        switchView("view-admin");
    });
}

async function switchView(viewId) {
    state.activeView = viewId;
    
    document.querySelectorAll(".nav-item").forEach(item => {
        if (item.getAttribute("data-target") === viewId) {
            item.classList.add("active");
        } else {
            item.classList.remove("active");
        }
    });

    document.querySelectorAll(".content-view").forEach(view => {
        if (view.id === viewId) {
            view.classList.add("active");
        } else {
            view.classList.remove("active");
        }
    });

    if (viewId === "view-admin") {
        await syncDatabaseState();
        renderAdminLayout();
    } else if (viewId === "view-explorer") {
        await syncDatabaseState();
        renderEventExplorer();
    }
}

// --- RENDER COUNTS ---
function renderGlobalStats() {
    const totalColleges = state.colleges.length;
    const totalEvents = state.events.filter(e => {
        const parentCol = state.colleges.find(c => c.key === e.collegeKey);
        return parentCol && parentCol.approved;
    }).length;
    
    // Sum registrations
    const approvedCollegeKeys = state.colleges.filter(c => c.approved).map(c => c.key);
    const approvedEvents = state.events.filter(e => approvedCollegeKeys.includes(e.collegeKey));
    const totalRegistrations = state.registrations.filter(r => approvedEvents.map(e => e.id).includes(r.eventId)).length + 
                               approvedEvents.reduce((sum, e) => sum + (e.registeredCount || 0), 0);

    const approvedColleges = state.colleges.filter(c => c.approved).length;

    document.getElementById("stat-colleges-count").textContent = totalColleges;
    document.getElementById("stat-events-count").textContent = totalEvents;
    document.getElementById("stat-registrations-count").textContent = totalRegistrations.toLocaleString();
    document.getElementById("stat-active-admins").textContent = `${approvedColleges} / ${totalColleges}`;
}

// --- SIMULATED STREAM LOGS ---
const FEED_UPDATES = [
    { template: "Database synchronization verified with cloud database.", priority: "low" },
    { template: "Telemetry check: Event control router holds healthy packets.", priority: "low" },
    { template: "Access verification: Token issued for Super Admin console.", priority: "active" },
    { template: "Registration node: Access request granted for new student.", priority: "low" },
    { template: "Gateway load: Server ping returned standard 11ms latency.", priority: "low" },
    { template: "Data Sync: Localstorage fallbacks ready for offline operations.", priority: "low" }
];

function renderLiveFeed() {
    const container = document.getElementById("live-stream-items");
    container.innerHTML = "";
    for (let i = 0; i < 4; i++) {
        const item = FEED_UPDATES[Math.floor(Math.random() * FEED_UPDATES.length)];
        const logHtml = createFeedItemHtml(item.template, getSimulatedTime(i * -2));
        container.insertAdjacentHTML("beforeend", logHtml);
    }
}

function createFeedItemHtml(text, timeStr) {
    const isSpecial = text.includes("issued") || text.includes("verification");
    return `
        <div class="stream-item ${isSpecial ? 'active-stream' : ''}">
            <span class="stream-dot"></span>
            <span class="stream-text">${text}</span>
            <span class="stream-time">${timeStr}</span>
        </div>
    `;
}

function getSimulatedTime(minutesOffset = 0) {
    const time = new Date();
    time.setMinutes(time.getMinutes() + minutesOffset);
    return time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function tickLiveFeed() {
    const container = document.getElementById("live-stream-items");
    const item = FEED_UPDATES[Math.floor(Math.random() * FEED_UPDATES.length)];
    const logHtml = createFeedItemHtml(item.template, getSimulatedTime(0));
    container.insertAdjacentHTML("afterbegin", logHtml);
    if (container.children.length > 6) {
        container.lastElementChild.remove();
    }
}

// --- PUBLIC EXPLORER ---
function renderEventExplorer() {
    const searchVal = document.getElementById("search-events-input").value.toLowerCase();
    const collegeFilter = document.getElementById("filter-college").value;
    const categoryFilter = document.getElementById("filter-category").value;
    
    // Dynamically render college option select box
    const select = document.getElementById("filter-college");
    const currentFilterVal = select.value;
    select.innerHTML = '<option value="all">All Colleges</option>';
    
    // Only approved colleges appear in filters
    const approvedColleges = state.colleges.filter(c => c.approved);
    approvedColleges.forEach(col => {
        const opt = document.createElement("option");
        opt.value = col.key;
        opt.textContent = col.name;
        select.appendChild(opt);
    });
    select.value = currentFilterVal;

    const grid = document.getElementById("explorer-events-grid");
    grid.innerHTML = "";

    // Show events hosted ONLY by approved colleges
    const approvedCollegeKeys = approvedColleges.map(c => c.key);
    
    const filtered = state.events.filter(evt => {
        const isApproved = approvedCollegeKeys.includes(evt.collegeKey);
        if (!isApproved) return false;

        const matchesSearch = evt.title.toLowerCase().includes(searchVal) || 
                              evt.description.toLowerCase().includes(searchVal) ||
                              evt.venue.toLowerCase().includes(searchVal);
        const matchesCollege = (collegeFilter === "all" || evt.collegeKey === collegeFilter);
        const matchesCategory = (categoryFilter === "all" || evt.category === categoryFilter);
        return matchesSearch && matchesCollege && matchesCategory;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="list-empty-state" style="grid-column: 1 / -1;">
                <i class="fa-solid fa-cloud-moon"></i>
                <p>No active event broadcasts matched your query filters.</p>
            </div>
        `;
        return;
    }

    filtered.forEach(evt => {
        const collegeMeta = state.colleges.find(c => c.key === evt.collegeKey) || { name: evt.collegeKey.toUpperCase() };
        const priceText = evt.ticketPrice === 0 ? '<span class="free-tag">Free</span>' : `$${evt.ticketPrice}`;
        const totalRegistrations = (evt.registeredCount || 0);

        const cardHtml = `
            <div class="event-card glass-card">
                <div class="card-college-header">
                    <span class="college-pill">${evt.collegeKey.toUpperCase()}</span>
                    <span class="card-category">${evt.category}</span>
                </div>
                <h3 class="card-title">${evt.title}</h3>
                <p class="card-desc">${evt.description}</p>
                <div class="card-metadata">
                    <div class="meta-field">
                        <i class="fa-solid fa-calendar-day"></i>
                        <span>${formatEventDate(evt.date)}</span>
                    </div>
                    <div class="meta-field">
                        <i class="fa-solid fa-map-location-dot"></i>
                        <span title="${evt.venue}">${evt.venue.split(' (')[0]}</span>
                    </div>
                    <div class="meta-field">
                        <i class="fa-solid fa-users"></i>
                        <span>${totalRegistrations} / ${evt.capacity} seats</span>
                    </div>
                    <div class="meta-field">
                        <i class="fa-solid fa-server"></i>
                        <span>Cloud Database</span>
                    </div>
                </div>
                <div class="card-actions">
                    <div class="ticket-price-badge">${priceText}</div>
                    <button class="btn btn-sm btn-outline" onclick="openBookingModal('${evt.id}')">
                        <i class="fa-solid fa-passport"></i> Register Access
                    </button>
                </div>
            </div>
        `;
        grid.insertAdjacentHTML("beforeend", cardHtml);
    });
}

function formatEventDate(dateTimeStr) {
    if (!dateTimeStr) return "";
    const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateTimeStr).toLocaleDateString('en-US', options);
}

// --- AUTHENTICATION FLOW CONTROLLERS ---
function setupAuthListeners() {
    // Toggles between Login and Register
    document.getElementById("toggle-to-register").addEventListener("click", () => {
        document.getElementById("admin-login-card").classList.add("hidden");
        document.getElementById("college-register-card").classList.remove("hidden");
    });
    document.getElementById("toggle-to-login").addEventListener("click", () => {
        document.getElementById("college-register-card").classList.add("hidden");
        document.getElementById("admin-login-card").classList.remove("hidden");
    });

    // Form Submits
    document.getElementById("login-form").addEventListener("submit", handleAdminLogin);
    document.getElementById("register-form").addEventListener("submit", handleCollegeRegister);
    document.getElementById("btn-admin-logout").addEventListener("click", handleAdminLogout);
}

async function handleAdminLogin(e) {
    e.preventDefault();
    const errorMsg = document.getElementById("login-error-msg");
    errorMsg.classList.add("hidden");

    const collegeKey = document.getElementById("login-college-key").value.trim().toLowerCase();
    const user = document.getElementById("login-username").value.trim();
    const pass = document.getElementById("login-password").value.trim();

    // 1. Check Super Admin Login Credentials
    if (collegeKey === "super" && user === "superadmin" && pass === "cloudsuperpass") {
        state.session = { type: "super", username: "superadmin" };
        sessionStorage.setItem("cec_session", JSON.stringify(state.session));
        document.getElementById("login-form").reset();
        await syncDatabaseState();
        renderAdminLayout();
        return;
    }

    // 2. Check College Admin Credentials
    const college = state.colleges.find(c => c.key === collegeKey);
    if (!college) {
        errorMsg.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> College Identifier not found.';
        errorMsg.classList.remove("hidden");
        return;
    }

    if (college.adminUser === user && college.adminPass === pass) {
        // Enforce Super Admin approval clearance status
        if (!college.approved) {
            errorMsg.innerHTML = '<i class="fa-solid fa-circle-xmark"></i> Access Denied: College pending approval by Super Admin.';
            errorMsg.classList.remove("hidden");
            return;
        }

        // Grant auth session
        state.session = { type: "college", key: college.key, username: user };
        sessionStorage.setItem("cec_session", JSON.stringify(state.session));
        document.getElementById("login-form").reset();
        await syncDatabaseState();
        renderAdminLayout();
    } else {
        errorMsg.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Invalid username or password.';
        errorMsg.classList.remove("hidden");
    }
}

async function handleCollegeRegister(e) {
    e.preventDefault();
    const errorMsg = document.getElementById("register-error-msg");
    const successMsg = document.getElementById("register-success-msg");
    errorMsg.classList.add("hidden");
    successMsg.classList.add("hidden");

    const name = document.getElementById("reg-college-name").value.trim();
    const key = document.getElementById("reg-college-key").value.trim().toLowerCase();
    const user = document.getElementById("reg-username").value.trim();
    const pass = document.getElementById("reg-password").value.trim();

    // Validation checks
    if (key === "super" || !/^[a-z0-9]+$/.test(key)) {
        errorMsg.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Invalid Key. Use alphanumeric characters only.';
        errorMsg.classList.remove("hidden");
        return;
    }

    // Check key collision
    const exists = state.colleges.some(c => c.key === key);
    if (exists) {
        errorMsg.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Key collision. College ID already registered.';
        errorMsg.classList.remove("hidden");
        return;
    }

    const newCollege = {
        name,
        key,
        adminUser: user,
        adminPass: pass,
        approved: false, // Default is Pending
        icon: "fa-landmark"
    };

    await dbService.saveCollege(newCollege);
    await syncDatabaseState();

    successMsg.classList.remove("hidden");
    document.getElementById("register-form").reset();
}

function handleAdminLogout() {
    state.session = null;
    sessionStorage.removeItem("cec_session");
    renderAdminLayout();
}

// --- RENDER DYNAMIC DASHBOARDS ---
function renderAdminLayout() {
    const authBox = document.getElementById("admin-auth-container");
    const dashBox = document.getElementById("admin-dashboard-container");
    const sessionDot = document.getElementById("session-role-dot");
    const sessionLbl = document.getElementById("session-role");

    // Clear alert dialog messages
    document.getElementById("login-error-msg").classList.add("hidden");
    document.getElementById("register-error-msg").classList.add("hidden");
    document.getElementById("register-success-msg").classList.add("hidden");

    if (!state.session) {
        // Guest mode: Show Login/Register forms
        authBox.classList.remove("hidden");
        dashBox.classList.add("hidden");
        document.getElementById("admin-login-card").classList.remove("hidden");
        document.getElementById("college-register-card").classList.add("hidden");
        
        sessionDot.className = "status-dot pulsing";
        sessionLbl.textContent = "Guest Mode";
        return;
    }

    // Authenticated mode: Show Dashboard
    authBox.classList.add("hidden");
    dashBox.classList.remove("hidden");

    const avatar = document.getElementById("admin-avatar-wrapper");
    const roleBadge = document.getElementById("admin-role-badge");
    const statsPanel = document.getElementById("sidebar-stats-panel");

    if (state.session.type === "super") {
        // Render Super Admin Console
        avatar.className = "avatar-glow super-admin-avatar";
        document.getElementById("admin-avatar-icon").className = "fa-solid fa-users-gear avatar-icon";
        document.getElementById("admin-user-title").textContent = "Super Admin";
        roleBadge.className = "admin-role-badge super-role";
        roleBadge.textContent = "MASTER GOVERNOR";
        document.getElementById("college-approval-badge-box").classList.add("hidden");
        
        // Hide sidebar stats (Super Admin stats are displayed in the workspace header)
        statsPanel.classList.add("hidden");

        // Swap Workspace Views
        document.getElementById("college-admin-workspace").classList.add("hidden");
        document.getElementById("super-admin-workspace").classList.remove("hidden");

        sessionDot.className = "status-dot pulsing dot-green";
        sessionLbl.textContent = "Super Admin";

        renderSuperWorkspace();
    } else {
        // Render College Admin Console
        const collKey = state.session.key;
        const college = state.colleges.find(c => c.key === collKey);
        
        avatar.className = "avatar-glow";
        document.getElementById("admin-avatar-icon").className = `fa-solid ${college.icon || 'fa-landmark'} avatar-icon`;
        document.getElementById("admin-user-title").textContent = college.name;
        roleBadge.className = "admin-role-badge";
        roleBadge.textContent = "CAMPUS CONTROLLER";
        
        const approvalBadge = document.getElementById("college-approval-badge");
        document.getElementById("college-approval-badge-box").classList.remove("hidden");
        approvalBadge.className = "status-pill status-pill-success";
        approvalBadge.textContent = "APPROVED SYNC";

        statsPanel.classList.remove("hidden");

        // Swap Workspace Views
        document.getElementById("college-admin-workspace").classList.remove("hidden");
        document.getElementById("super-admin-workspace").classList.add("hidden");

        sessionDot.className = "status-dot pulsing dot-green";
        sessionLbl.textContent = `${collKey.toUpperCase()} Admin`;

        renderCollegeWorkspace(collKey);
    }
}

// --- RENDER WORKSPACE: COLLEGE ADMIN ---
function renderCollegeWorkspace(collKey) {
    const college = state.colleges.find(c => c.key === collKey);
    document.getElementById("workspace-college-name").textContent = `${college.name} Event Control Console`;

    const collegeEvents = state.events.filter(e => e.collegeKey === collKey);
    
    // Recalculate stats
    const totalEvents = collegeEvents.length;
    const totalBookings = collegeEvents.reduce((sum, e) => sum + (e.registeredCount || 0), 0);
    const revenue = collegeEvents.reduce((sum, e) => sum + ((e.registeredCount || 0) * e.ticketPrice), 0);

    document.getElementById("admin-stat-events").textContent = totalEvents;
    document.getElementById("admin-stat-bookings").textContent = totalBookings;
    document.getElementById("admin-stat-revenue").textContent = `$${revenue.toLocaleString()}`;

    // Render event table rows
    const tableBody = document.getElementById("admin-events-list");
    tableBody.innerHTML = "";

    if (collegeEvents.length === 0) {
        tableBody.innerHTML = `
            <div class="list-empty-state">
                <i class="fa-solid fa-folder-open"></i>
                <p>No active event configurations found. Create one above.</p>
            </div>
        `;
    } else {
        collegeEvents.forEach(evt => {
            const bookingsVal = `${evt.registeredCount} / ${evt.capacity}`;
            const rowHtml = `
                <div class="table-body-row">
                    <span class="tbl-col col-title" title="${evt.title}">${evt.title}</span>
                    <span class="tbl-col col-category"><i class="fa-solid fa-tag text-muted"></i> ${evt.category}</span>
                    <span class="tbl-col col-date">${formatEventDate(evt.date)}</span>
                    <span class="tbl-col col-registrations">${bookingsVal}</span>
                    <div class="tbl-col col-actions">
                        <button class="btn btn-sm btn-outline" style="padding: 0.25rem 0.5rem" onclick="openEditEventModal('${evt.id}')">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" style="padding: 0.25rem 0.5rem" onclick="deleteEvent('${evt.id}')">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </div>
            `;
            tableBody.insertAdjacentHTML("beforeend", rowHtml);
        });
    }

    // Render bookings table rows
    const bookingsList = document.getElementById("admin-bookings-list");
    bookingsList.innerHTML = "";

    const collegeEventIds = collegeEvents.map(e => e.id);
    const collRegistrations = state.registrations.filter(r => collegeEventIds.includes(r.eventId));

    if (collRegistrations.length === 0) {
        bookingsList.innerHTML = `
            <div class="list-empty-state">
                <i class="fa-solid fa-clipboard-list"></i>
                <p>No student check-ins registered under your event nodes.</p>
            </div>
        `;
    } else {
        collRegistrations.forEach(reg => {
            const associatedEvt = state.events.find(e => e.id === reg.eventId);
            const evtTitle = associatedEvt ? associatedEvt.title : "Unknown Event";
            
            const regRowHtml = `
                <div class="table-body-row">
                    <span class="tbl-col col-user">${reg.studentName}</span>
                    <span class="tbl-col col-email">${reg.studentEmail}</span>
                    <span class="tbl-col col-event" title="${evtTitle}">${evtTitle}</span>
                    <span class="tbl-col col-ticket">${reg.ticketId}</span>
                    <span class="tbl-col col-status">
                        <span class="status-pill status-pill-success">CONFIRMED</span>
                    </span>
                </div>
            `;
            bookingsList.insertAdjacentHTML("beforeend", regRowHtml);
        });
    }
}

// --- RENDER WORKSPACE: SUPER ADMIN ---
function renderSuperWorkspace() {
    const listBody = document.getElementById("super-colleges-list");
    listBody.innerHTML = "";

    if (state.colleges.length === 0) {
        listBody.innerHTML = `
            <div class="list-empty-state">
                <i class="fa-solid fa-globe"></i>
                <p>No colleges found in directory database.</p>
            </div>
        `;
        return;
    }

    state.colleges.forEach(col => {
        const statusHtml = col.approved 
            ? `<span class="status-pill status-pill-success">APPROVED</span>` 
            : `<span class="status-pill status-pill-warning">PENDING APPROVAL</span>`;
            
        const actionBtn = col.approved
            ? `<button class="btn btn-sm btn-danger-hud" style="padding: 0.25rem 0.75rem;" onclick="suspendCollegeStatus('${col.key}')">Suspend Access</button>`
            : `<button class="btn btn-sm btn-success-hud" style="padding: 0.25rem 0.75rem;" onclick="approveCollegeStatus('${col.key}')">Approve Access</button>`;

        const rowHtml = `
            <div class="table-body-row">
                <span class="tbl-col" style="flex: 2.2; font-weight: 600; color: var(--text-primary);"><i class="fa-solid ${col.icon || 'fa-landmark'} text-gold" style="margin-right: 0.5rem"></i> ${col.name}</span>
                <span class="tbl-col" style="flex: 1.2; font-family: monospace;">${col.key}</span>
                <span class="tbl-col" style="flex: 1.6;">${col.adminUser}</span>
                <span class="tbl-col" style="flex: 1.5;">${statusHtml}</span>
                <span class="tbl-col" style="flex: 1.7; padding-right: 0;">${actionBtn}</span>
            </div>
        `;
        listBody.insertAdjacentHTML("beforeend", rowHtml);
    });
}

// --- SUPER ADMIN LOGIC INTERACTIONS ---
window.approveCollegeStatus = async function(collegeKey) {
    const college = state.colleges.find(c => c.key === collegeKey);
    if (!college) return;

    college.approved = true;
    await dbService.saveCollege(college);
    await syncDatabaseState();
    renderSuperWorkspace();
    renderGlobalStats();
};

window.suspendCollegeStatus = async function(collegeKey) {
    const college = state.colleges.find(c => c.key === collegeKey);
    if (!college) return;

    college.approved = false;
    await dbService.saveCollege(college);
    await syncDatabaseState();
    renderSuperWorkspace();
    renderGlobalStats();
};

// --- CRUD EVENT HANDLERS ---
function setupEventHandlers() {
    document.getElementById("search-events-input").addEventListener("input", renderEventExplorer);
    document.getElementById("filter-college").addEventListener("change", renderEventExplorer);
    document.getElementById("filter-category").addEventListener("change", renderEventExplorer);

    document.getElementById("btn-create-event").addEventListener("click", openCreateEventModal);
    document.getElementById("event-modal-close").addEventListener("click", closeEventModal);
    document.getElementById("btn-event-cancel").addEventListener("click", closeEventModal);

    document.getElementById("event-form").addEventListener("submit", handleEventFormSubmit);

    document.getElementById("ticket-modal-close").addEventListener("click", closeTicketModal);
    document.getElementById("ticket-registration-form").addEventListener("submit", handleTicketRegistration);
}

function openCreateEventModal() {
    const modal = document.getElementById("event-modal");
    document.getElementById("event-modal-title").innerHTML = `<i class="fa-solid fa-square-plus text-crimson"></i> REGISTER NEW EVENT`;
    document.getElementById("form-event-id").value = "";
    document.getElementById("event-form").reset();
    modal.classList.add("active");
}

function openEditEventModal(eventId) {
    const evt = state.events.find(e => e.id === eventId);
    if (!evt) return;

    const modal = document.getElementById("event-modal");
    document.getElementById("event-modal-title").innerHTML = `<i class="fa-solid fa-pen-to-square text-crimson"></i> EDIT EVENT NODES`;
    
    document.getElementById("form-event-id").value = evt.id;
    document.getElementById("form-title").value = evt.title;
    document.getElementById("form-category").value = evt.category;
    document.getElementById("form-date").value = evt.date;
    document.getElementById("form-venue").value = evt.venue;
    document.getElementById("form-capacity").value = evt.capacity;
    document.getElementById("form-ticket-price").value = evt.ticketPrice;
    document.getElementById("form-description").value = evt.description;

    modal.classList.add("active");
}

function closeEventModal() {
    document.getElementById("event-modal").classList.remove("active");
}

async function handleEventFormSubmit(e) {
    e.preventDefault();
    
    const eventId = document.getElementById("form-event-id").value;
    const title = document.getElementById("form-title").value;
    const category = document.getElementById("form-category").value;
    const date = document.getElementById("form-date").value;
    const venue = document.getElementById("form-venue").value;
    const capacity = parseInt(document.getElementById("form-capacity").value);
    const ticketPrice = parseFloat(document.getElementById("form-ticket-price").value);
    const description = document.getElementById("form-description").value;

    const collKey = state.session.key;

    if (eventId) {
        const evtIndex = state.events.findIndex(e => e.id === eventId);
        if (evtIndex !== -1) {
            const updatedEvt = {
                ...state.events[evtIndex],
                title,
                category,
                date,
                venue,
                capacity,
                ticketPrice,
                description
            };
            await dbService.saveEvent(updatedEvt);
        }
    } else {
        const newEvt = {
            id: `evt-${collKey}-${Date.now()}`,
            title,
            category,
            date,
            venue,
            capacity,
            ticketPrice,
            description,
            collegeKey: collKey,
            registeredCount: 0
        };
        await dbService.saveEvent(newEvt);
    }

    await syncDatabaseState();
    saveToStorage(); // Triggers UI rerender
    closeEventModal();
}

window.deleteEvent = async function(eventId) {
    if (confirm("System Alert: Are you sure you want to permanently delete this event node? This action wipes all bookings.")) {
        await dbService.deleteEvent(eventId);
        await syncDatabaseState();
        saveToStorage();
    }
};

window.openEditEventModal = function(id) {
    openEditEventModal(id);
};

// --- CUSTOM TICKETING CONTROL ---
window.openBookingModal = function(eventId) {
    const evt = state.events.find(e => e.id === eventId);
    if (!evt) return;

    state.selectedRegisterEvent = evt;

    document.getElementById("reg-event-id").value = evt.id;
    document.getElementById("reg-event-title-sub").textContent = `${evt.title.toUpperCase()} (Hosted by ${evt.collegeKey.toUpperCase()})`;
    document.getElementById("ticket-registration-form").reset();
    
    document.getElementById("ticket-form-step").classList.remove("hidden");
    document.getElementById("ticket-result-step").classList.add("hidden");
    document.getElementById("ticket-modal").classList.add("active");
};

function closeTicketModal() {
    document.getElementById("ticket-modal").classList.remove("active");
    state.selectedRegisterEvent = null;
}

async function handleTicketRegistration(e) {
    e.preventDefault();
    
    const eventId = document.getElementById("reg-event-id").value;
    const studentName = document.getElementById("reg-student-name").value;
    const studentEmail = document.getElementById("reg-student-email").value;

    const eventObj = state.events.find(evt => evt.id === eventId);
    if (!eventObj) return;

    if (eventObj.registeredCount >= eventObj.capacity) {
        alert("Broadcast Error: This event configuration has hit its capacity limit.");
        return;
    }

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const ticketId = `CEC-${eventObj.collegeKey.substring(0,3).toUpperCase()}-${randomSuffix}`;

    const newReg = {
        id: `reg-${Date.now()}`,
        studentName,
        studentEmail,
        eventId,
        ticketId,
        registrationDate: new Date().toISOString(),
        status: "Confirmed"
    };

    // Save registration and update event counts in database
    await dbService.saveRegistration(newReg);
    eventObj.registeredCount = (eventObj.registeredCount || 0) + 1;
    await dbService.saveEvent(eventObj);

    await syncDatabaseState();
    saveToStorage();

    // Populate Virtual Holographic Ticket Preview
    document.getElementById("ticket-college-seal").textContent = eventObj.collegeKey.toUpperCase();
    document.getElementById("t-event-title").textContent = eventObj.title;
    document.getElementById("t-student-name").textContent = studentName;
    document.getElementById("t-event-date").textContent = formatEventDate(eventObj.date);
    document.getElementById("t-event-venue").textContent = eventObj.venue;
    document.getElementById("t-id").textContent = ticketId;
    document.getElementById("t-serial").textContent = generateBinaryString(ticketId);

    document.getElementById("ticket-form-step").classList.add("hidden");
    document.getElementById("ticket-result-step").classList.remove("hidden");
}

function saveToStorage() {
    renderGlobalStats();
    renderEventExplorer();
    const session = state.session;
    if (session && session.type === "college") {
        renderCollegeWorkspace(session.key);
    } else if (session && session.type === "super") {
        renderSuperWorkspace();
    }
}

function generateBinaryString(seed) {
    let output = "";
    for (let i = 0; i < Math.min(seed.length, 6); i++) {
        output += seed.charCodeAt(i).toString(2) + " ";
    }
    return output.trim();
}

// Initialise System
document.addEventListener("DOMContentLoaded", initSystem);
