
document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------
    // State & DOM Elements
    // ----------------------------------------------------
    let allJobs = [];
    let currentJobs = [];
    let currentPage = 1;
    const JOBS_PER_PAGE = 5;

    // ----------------------------------------------------
    // State & DOM Elements
    // ----------------------------------------------------
    const jobsList = document.getElementById('jobs-list');
    const jobCountSpan = document.getElementById('job-count');
    const pagination = document.getElementById('pagination');
    const emptyState = document.getElementById('empty-state');
    const savedBadge = document.getElementById('saved-badge');

    // Search & Filter elements
    const heroKeyword = document.getElementById('hero-keyword');
    const heroLocation = document.getElementById('hero-location');
    const filterSalary = document.getElementById('filter-salary');
    const salaryVal = document.getElementById('salary-val');

    // Advanced Search
    const advToggle = document.querySelector('.advanced-search-toggle');
    const advPanel = document.getElementById('advanced-search-panel');
    const advExp = document.getElementById('adv-experience');
    const advType = document.getElementById('adv-type');
    const advMode = document.getElementById('adv-mode');

    // Sidebar Filters
    const locCheckboxes = document.querySelectorAll('.filter-loc');
    const typeCheckboxes = document.querySelectorAll('.filter-type');
    const expRadios = document.querySelectorAll('.filter-exp');
    const modeCheckboxes = document.querySelectorAll('.filter-mode');
    const skillCheckboxes = document.querySelectorAll('.filter-skill');
    const applyFiltersBtn = document.getElementById('apply-filters-btn');
    const clearFiltersBtn = document.getElementById('clear-filters-btn');
    const emptyClearBtn = document.getElementById('empty-clear-filters');
    const sortDropdown = document.getElementById('sort-jobs');

    // Navigation & Mobile menu
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const mobileMenu = document.querySelector('.mobile-menu');

    // Modal
    const modal = document.getElementById('job-modal');
    const modalClose = document.getElementById('modal-close');
    const modalBody = document.getElementById('modal-body');

    // Auth Modal
    const authModal = document.getElementById('auth-modal');
    const authModalClose = document.getElementById('auth-modal-close');
    const authForm = document.getElementById('auth-form');
    const authToggleBtn = document.getElementById('auth-toggle-btn');
    const authSubmitBtn = document.getElementById('auth-submit-btn');
    const authBtn = document.getElementById('auth-btn');
    
    let isSignupMode = false;

    // Theme Toggle
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const isDark = document.body.getAttribute('data-theme') === 'dark';
            document.body.setAttribute('data-theme', isDark ? 'light' : 'dark');
            themeToggle.innerHTML = isDark ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
        });
    }

    // Firebase Config
    const firebaseConfig = {
      apiKey: "AIzaSyA3esIAKUJDfBnFuv6NbPLCIqrk9kACSF4",
      authDomain: "jobscope-d97f4.firebaseapp.com",
      projectId: "jobscope-d97f4",
      storageBucket: "jobscope-d97f4.firebasestorage.app",
      messagingSenderId: "486115351412",
      appId: "1:486115351412:web:19a8353ea6a70c5a056a21",
      measurementId: "G-P5Q5RTEFQN"
    };

    if (typeof firebase !== 'undefined') {
        firebase.initializeApp(firebaseConfig);
    }
    const auth = typeof firebase !== 'undefined' ? firebase.auth() : null;

    // Local Storage for Saved Jobs
    let savedJobIds = JSON.parse(localStorage.getItem('jobscope_saved')) || [];

    // ----------------------------------------------------
    // Initialization
    // ----------------------------------------------------
    async function init() {
        updateSavedBadge();
        showSkeletons();

        let loadedJobs = [];

        try {
            const response = await fetch('http://127.0.0.1:8000/api/jobs');
            if (!response.ok) {
                throw new Error(`API returned ${response.status}`);
            }

            const data = await response.json();
            if (Array.isArray(data) && data.length > 0) {
                loadedJobs = data.map(job => ({
                    id: job.job_id,
                    title: job.title,
                    company: job.company ? job.company.company_name : "Unknown Company",
                    location: job.location,
                    salaryMin: Number(job.salary_min ?? 0),
                    salaryMax: Number(job.salary_max ?? 0),
                    experience: `${job.experience_min ?? 0}-${job.experience_max ?? 0} Years`,
                    type: job.job_type,
                    mode: job.work_mode,
                    skills: Array.isArray(job.skills) ? job.skills : [],
                    posted: "Recently",
                    source: job.source,
                    avatar: job.company ? job.company.company_name.charAt(0).toUpperCase() : "U",
                    color: ["#EA4335", "#4285F4", "#34A853", "#FBBC05"][Math.floor(Math.random() * 4)]
                }));
            } else {
                showToast('No jobs found in the database');
            }
        } catch (error) {
            console.error("Error fetching jobs from API:", error);
            showToast("API not reachable");
        }

        allJobs = [...loadedJobs];
        currentJobs = [...loadedJobs];

        renderJobs();
        renderSavedJobs();
        renderRecommendations();
        animateCounters();

        setupEventListeners();
    }

    function setupEventListeners() {
        // Search Form Submit
        document.getElementById('hero-search-form').addEventListener('submit', (e) => {
            e.preventDefault();
            document.getElementById('jobs-section').scrollIntoView({ behavior: 'smooth' });
            applyFilters();
        });

        // Advanced Panel toggle
        advToggle.addEventListener('click', () => {
            advPanel.classList.toggle('open');
        });

        // Salary slider
        filterSalary.addEventListener('input', (e) => {
            salaryVal.textContent = e.target.value;
        });

        // Apply / Clear filters
        applyFiltersBtn.addEventListener('click', applyFilters);
        clearFiltersBtn.addEventListener('click', clearFilters);
        emptyClearBtn.addEventListener('click', clearFilters);

        // Sorting
        sortDropdown.addEventListener('change', () => {
            sortJobs();
            renderJobs();
        });

        // Mobile Menu
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('open');
        });

        // Pill buttons click
        document.querySelectorAll('.pill-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                heroKeyword.value = e.target.textContent;
                document.getElementById('jobs-section').scrollIntoView({ behavior: 'smooth' });
                applyFilters();
            });
        });

        // Modal close
        modalClose.addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
            if(e.key === 'Escape' && authModal && authModal.classList.contains('active')) authModal.classList.remove('active');
        });

        // Auth Modal events
        if (authBtn) {
            authBtn.addEventListener('click', (e) => {
                e.preventDefault();
                if (auth && auth.currentUser) {
                    auth.signOut().then(() => showToast("Logged out successfully"));
                } else if (authModal) {
                    authModal.classList.add('active');
                }
            });
        }
        
        if (authModalClose && authModal) {
            authModalClose.addEventListener('click', () => authModal.classList.remove('active'));
            authModal.addEventListener('click', (e) => {
                if(e.target === authModal) authModal.classList.remove('active');
            });
        }

        if (authToggleBtn && authModal) {
            authToggleBtn.addEventListener('click', () => {
                isSignupMode = !isSignupMode;
                authToggleBtn.innerHTML = isSignupMode ? "Already have an account? <b>Sign In</b>" : "Don't have an account? <b>Sign Up</b>";
                authSubmitBtn.textContent = isSignupMode ? "Sign Up" : "Sign In";
                const title = document.getElementById('auth-modal-title');
                const subtitle = document.getElementById('auth-modal-subtitle');
                if (title) title.textContent = isSignupMode ? "Create an Account" : "Welcome Back";
                if (subtitle) subtitle.textContent = isSignupMode ? "Join us to find your next opportunity" : "Sign in to unlock your dream career";
            });
        }

        if (authForm) {
            authForm.addEventListener('submit', (e) => {
                e.preventDefault();
                if (!auth) {
                    showToast("Firebase is not initialized. Please add your config.");
                    return;
                }
                const email = document.getElementById('auth-email').value;
                const password = document.getElementById('auth-password').value;
                
                if (isSignupMode) {
                    auth.createUserWithEmailAndPassword(email, password)
                        .then(() => {
                            showToast("Signed up successfully!");
                            authModal.classList.remove('active');
                            authForm.reset();
                        })
                        .catch(err => showToast(err.message));
                } else {
                    auth.signInWithEmailAndPassword(email, password)
                        .then(() => {
                            showToast("Logged in successfully!");
                            authModal.classList.remove('active');
                            authForm.reset();
                        })
                        .catch(err => showToast(err.message));
                }
            });
        }

        if (auth) {
            auth.onAuthStateChanged((user) => {
                if (user) {
                    if (authBtn) authBtn.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i> Log Out';
                } else {
                    if (authBtn) authBtn.innerHTML = 'Sign In';
                }
            });
        }
    }

    // ----------------------------------------------------
    // Core Functions
    // ----------------------------------------------------

    function applyFilters() {
        showSkeletons();

        setTimeout(() => {
            const keyword = heroKeyword.value.toLowerCase();
            const location = heroLocation.value.toLowerCase();

            const selectedLocs = Array.from(locCheckboxes).filter(cb => cb.checked).map(cb => cb.value);
            const selectedTypes = Array.from(typeCheckboxes).filter(cb => cb.checked).map(cb => cb.value);
            const selectedMode = Array.from(modeCheckboxes).filter(cb => cb.checked).map(cb => cb.value);
            const selectedSkills = Array.from(skillCheckboxes).filter(cb => cb.checked).map(cb => cb.value);

            const selectedExp = Array.from(expRadios).find(r => r.checked)?.value;
            const minSal = parseInt(filterSalary.value) || 0;

            const advE = advExp.value;
            const advT = advType.value;
            const advM = advMode.value;

            currentJobs = allJobs.filter(job => {
                // Keyword match (title, company, skills)
                if (keyword && !job.title.toLowerCase().includes(keyword) && !job.company.toLowerCase().includes(keyword) && !job.skills.some(s => s.toLowerCase().includes(keyword))) return false;

                // Location match
                if (location && !job.location.toLowerCase().includes(location)) return false;

                // Sidebar match
                if (selectedLocs.length && !selectedLocs.includes(job.location) && !(selectedLocs.includes('India') && job.location !== 'Remote')) return false;
                if (selectedTypes.length && !selectedTypes.includes(job.type)) return false;
                if (selectedMode.length && !selectedMode.includes(job.mode)) return false;
                if (selectedSkills.length && !selectedSkills.some(skill => job.skills.includes(skill))) return false;
                if (selectedExp && job.experience !== selectedExp) return false;
                if (job.salaryMax < minSal) return false;

                // Adv panel match
                if (advE && job.experience !== advE) return false;
                if (advT && job.type !== advT) return false;
                if (advM && job.mode !== advM) return false;

                return true;
            });

            currentPage = 1;
            sortJobs();
            renderJobs();

            if (keyword) renderRecommendations(keyword);

            showToast('Filters applied successfully');
        }, 500);
    }

    function clearFilters() {
        heroKeyword.value = '';
        heroLocation.value = '';
        locCheckboxes.forEach(cb => cb.checked = false);
        typeCheckboxes.forEach(cb => cb.checked = false);
        modeCheckboxes.forEach(cb => cb.checked = false);
        skillCheckboxes.forEach(cb => cb.checked = false);
        expRadios.forEach(cb => cb.checked = false);

        filterSalary.value = 0;
        salaryVal.textContent = '0';

        advExp.value = '';
        advType.value = '';
        advMode.value = '';

        currentJobs = [...allJobs];
        currentPage = 1;
        sortDropdown.value = 'relevance';
        sortJobs();

        showSkeletons();
        setTimeout(() => {
            renderJobs();
            showToast('Filters cleared');
        }, 300);
    }

    function sortJobs() {
        const criteria = sortDropdown.value;
        if (criteria === 'salary-high') {
            currentJobs.sort((a, b) => b.salaryMax - a.salaryMax);
        } else if (criteria === 'salary-low') {
            currentJobs.sort((a, b) => a.salaryMax - b.salaryMax);
        } else if (criteria === 'newest') {
            // Mock sort for newest, usually would parse date string
            currentJobs.sort((a, b) => a.id - b.id);
        } else {
            // relevance - default mock order
            currentJobs.sort((a, b) => a.id - b.id);
        }
    }

    function showSkeletons() {
        jobsList.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            jobsList.innerHTML += `
            <div class="job-card skeleton">
                <div class="job-card-header">
                    <div class="job-card-main">
                        <div class="company-avatar skeleton-box" style="color:transparent">.</div>
                        <div>
                            <div class="skeleton-box" style="width: 150px; height: 20px; margin-bottom: 8px;"></div>
                            <div class="skeleton-box" style="width: 100px; height: 15px;"></div>
                        </div>
                    </div>
                </div>
                <div class="skeleton-box" style="width: 80%; height: 15px;"></div>
                <div class="skeleton-box" style="width: 60%; height: 15px;"></div>
            </div>`;
        }
        emptyState.classList.add('hidden');
        pagination.innerHTML = '';
    }

    function renderJobs() {
        jobsList.innerHTML = '';
        jobCountSpan.textContent = currentJobs.length;

        if (currentJobs.length === 0) {
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');

        const startIndex = (currentPage - 1) * JOBS_PER_PAGE;
        const endIndex = startIndex + JOBS_PER_PAGE;
        const pageJobs = currentJobs.slice(startIndex, endIndex);

        pageJobs.forEach(job => {
            const isSaved = savedJobIds.includes(job.id);
            const card = document.createElement('div');
            card.className = 'job-card fade-in';
            card.innerHTML = `
                <div class="job-card-header">
                    <div class="job-card-main">
                        <div class="company-avatar" style="background-color: ${job.color}20; color: ${job.color}">${job.avatar}</div>
                        <div>
                            <h3 class="job-title">${job.title}</h3>
                            <div class="company-name">${job.company}</div>
                        </div>
                    </div>
                    <button class="btn-save ${isSaved ? 'saved' : ''}" onclick="toggleSave(${job.id}, event)" title="Save Job">
                        <i class="${isSaved ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
                    </button>
                </div>
                
                <div class="job-meta">
                    <span><i class="fa-solid fa-location-dot"></i> ${job.location}</span>
                    <span><i class="fa-solid fa-briefcase"></i> ${job.experience}</span>
                    <span><i class="fa-regular fa-clock"></i> ${job.type}</span>
                    <span><i class="fa-solid fa-house-laptop"></i> ${job.mode}</span>
                </div>
                
                <div class="job-salary">${job.salaryMin > 0 || job.salaryMax > 0 ? `₹${job.salaryMin} LPA – ₹${job.salaryMax} LPA` : 'Salary Not Disclosed'}</div>
                
                <div class="job-tags">
                    ${job.skills.map(s => `<span class="tag">${s}</span>`).join('')}
                </div>
                
                <div class="job-card-footer">
                    <span class="posted-time">Posted: ${job.posted} • Source: ${job.source}</span>
                    <button class="btn btn-primary" onclick="openModal(${job.id})">View Details</button>
                </div>
            `;
            jobsList.appendChild(card);
        });

        renderPagination();
    }

    function renderPagination() {
        const totalPages = Math.ceil(currentJobs.length / JOBS_PER_PAGE);
        pagination.innerHTML = '';

        if (totalPages <= 1) return;

        const prevBtn = document.createElement('button');
        prevBtn.className = 'page-btn wide';
        prevBtn.textContent = '← Previous';
        prevBtn.disabled = currentPage === 1;
        prevBtn.onclick = () => { currentPage--; renderJobs(); document.getElementById('jobs-section').scrollIntoView(); };
        pagination.appendChild(prevBtn);

        for (let i = 1; i <= totalPages; i++) {
            const btn = document.createElement('button');
            btn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
            btn.textContent = i;
            btn.onclick = () => { currentPage = i; renderJobs(); document.getElementById('jobs-section').scrollIntoView(); };
            pagination.appendChild(btn);
        }

        const nextBtn = document.createElement('button');
        nextBtn.className = 'page-btn wide';
        nextBtn.textContent = 'Next →';
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.onclick = () => { currentPage++; renderJobs(); document.getElementById('jobs-section').scrollIntoView(); };
        pagination.appendChild(nextBtn);
    }

    // ----------------------------------------------------
    // Save Jobs functionality
    // ----------------------------------------------------
    window.toggleSave = function (id, event) {
        if (event) event.stopPropagation();

        const idx = savedJobIds.indexOf(id);
        if (idx > -1) {
            savedJobIds.splice(idx, 1);
            showToast('Job removed from saved jobs');
        } else {
            savedJobIds.push(id);
            showToast('Job saved successfully');
        }
        localStorage.setItem('jobscope_saved', JSON.stringify(savedJobIds));
        updateSavedBadge();

        // Re-render to update UI states
        renderJobs();
        renderSavedJobs();
    }

    function updateSavedBadge() {
        savedBadge.textContent = savedJobIds.length;
    }

    function renderSavedJobs() {
        const savedContainer = document.getElementById('saved-jobs-list');
        const emptySaved = document.getElementById('saved-empty');

        const jobsToRender = allJobs.filter(job => savedJobIds.includes(job.id));

        // Clean out existing cards, keep empty state element
        Array.from(savedContainer.children).forEach(child => {
            if (child.id !== 'saved-empty') child.remove();
        });

        if (jobsToRender.length === 0) {
            emptySaved.style.display = 'block';
            return;
        }

        emptySaved.style.display = 'none';

        jobsToRender.forEach(job => {
            const card = document.createElement('div');
            card.className = 'job-card mb-4 fade-in';
            card.style.marginBottom = '16px'; // inline for quick separation
            card.innerHTML = `
                <div class="job-card-header">
                    <div class="job-card-main">
                        <div class="company-avatar" style="background-color: ${job.color}20; color: ${job.color}">${job.avatar}</div>
                        <div>
                            <h3 class="job-title">${job.title}</h3>
                            <div class="company-name">${job.company}</div>
                        </div>
                    </div>
                    <button class="btn btn-outline" onclick="toggleSave(${job.id}, event)">Remove</button>
                </div>
                <div class="job-meta mt-4">
                    <span><i class="fa-solid fa-location-dot"></i> ${job.location}</span>
                    <span>${job.salaryMin > 0 || job.salaryMax > 0 ? `₹${job.salaryMin}L - ₹${job.salaryMax}L` : 'Salary Not Disclosed'}</span>
                </div>
                <div class="mt-4">
                    <button class="btn btn-primary btn-sm" onclick="openModal(${job.id})">View Details</button>
                </div>
            `;
            savedContainer.appendChild(card);
        });
    }

    // ----------------------------------------------------
    // Recommendations
    // ----------------------------------------------------
    function renderRecommendations(keyword = "Software") {
        const container = document.getElementById('recommended-list');
        container.innerHTML = '';

        // simple mock logic: pick 4 random or vaguely matching jobs
        let recs = allJobs.filter(j => j.title.toLowerCase().includes(keyword.toLowerCase()));
        if (recs.length < 4) {
            recs = [...recs, ...allJobs.filter(j => !recs.includes(j))].slice(0, 4);
        } else {
            recs = recs.slice(0, 4);
        }

        recs.forEach(job => {
            const card = document.createElement('div');
            card.className = 'job-card';
            card.innerHTML = `
                <h3 class="job-title">${job.title}</h3>
                <div class="company-name">${job.company}</div>
                <div class="job-meta mt-4">
                    <span><i class="fa-solid fa-location-dot"></i> ${job.location}</span>
                </div>
                <button class="btn btn-outline w-100 mt-4" onclick="openModal(${job.id})">View Job</button>
            `;
            container.appendChild(card);
        });
    }

    // ----------------------------------------------------
    // Modal
    // ----------------------------------------------------
    window.openModal = function (id) {
        const job = allJobs.find(j => j.id === id);
        if (!job) return;

        const isSaved = savedJobIds.includes(job.id);

        modalBody.innerHTML = `
            <div class="modal-header">
                <h2 class="modal-title">${job.title}</h2>
                <div class="modal-company">${job.company}</div>
                <div class="modal-meta">
                    <span><i class="fa-solid fa-location-dot"></i> ${job.location}</span>
                    <span><i class="fa-solid fa-briefcase"></i> ${job.experience}</span>
                    <span><i class="fa-regular fa-clock"></i> ${job.type}</span>
                    <span><i class="fa-solid fa-house-laptop"></i> ${job.mode}</span>
                    <span style="font-weight:600; color:var(--text-primary)">${job.salaryMin > 0 || job.salaryMax > 0 ? `₹${job.salaryMin} LPA – ₹${job.salaryMax} LPA` : 'Salary Not Disclosed'}</span>
                </div>
            </div>
            
            <div class="modal-section">
                <h3>Job Description</h3>
                <p>We are looking for a highly skilled ${job.title} to join our dynamic team at ${job.company}. You will be responsible for designing, developing, and maintaining high-quality solutions that scale. This is a unique opportunity to work with cutting-edge technologies.</p>
            </div>

            <div class="modal-section">
                <h3>Required Skills</h3>
                <div class="job-tags" style="margin-top:8px;">
                    ${job.skills.map(s => `<span class="tag">${s}</span>`).join('')}
                </div>
            </div>

            <div class="modal-section">
                <h3>Responsibilities</h3>
                <ul>
                    <li>Develop and maintain robust, scalable applications.</li>
                    <li>Collaborate with cross-functional teams to define and design new features.</li>
                    <li>Write clean, testable, and efficient code.</li>
                    <li>Participate in code reviews and architectural discussions.</li>
                </ul>
            </div>

            <div class="modal-actions">
                <button class="btn btn-primary" onclick="applyJob('${job.source_url}')">Apply Now <i class="fa-solid fa-arrow-up-right-from-square" style="margin-left:8px;"></i></button>
                <button class="btn btn-outline" onclick="toggleSave(${job.id}); openModal(${job.id})">
                    <i class="${isSaved ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i> ${isSaved ? 'Saved' : 'Save Job'}
                </button>
                <button class="btn btn-icon" onclick="shareJob()"><i class="fa-solid fa-share-nodes"></i></button>
            </div>
        `;

        modal.classList.add('active');
        document.body.style.overflow = 'hidden'; // prevent background scrolling
    }

    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }

    window.applyJob = function (url) {
        showToast('Redirecting to application portal...');
        setTimeout(() => {
            closeModal();
            if (url && url !== 'undefined' && url !== 'null') {
                window.open(url, '_blank');
            }
        }, 1000);
    }
    window.shareJob = function () {
        showToast('Link copied to clipboard!');
    }

    // ----------------------------------------------------
    // Utilities
    // ----------------------------------------------------
    function showToast(message) {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;

        container.appendChild(toast);

        // Trigger animation
        setTimeout(() => toast.classList.add('show'), 10);

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    function animateCounters() {
        const counters = document.querySelectorAll('.stat-number');
        const speed = 200;

        const animate = (counter) => {
            const target = +counter.getAttribute('data-target');
            const suffix = counter.getAttribute('data-suffix') || '';
            const count = +counter.innerText.replace(/\D/g, '');
            const inc = target / speed;

            if (count < target) {
                counter.innerText = Math.ceil(count + inc) + (target > 1000 ? 'K+' : '+') + suffix;
                setTimeout(() => animate(counter), 20);
            } else {
                counter.innerText = (target > 1000 ? (target / 1000) + 'K+' : target + '+') + suffix;
                if (suffix === '%') counter.innerText = target + '%';
            }
        };

        // Simple Intersection Observer to trigger when in view
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animate(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        counters.forEach(c => observer.observe(c));
    }

    // Start everything
    init();
});
