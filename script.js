// Blogger Configuration - CHANGE THIS TO YOUR BLOG URL
// Your actual blog configuration
const BLOG_URL = 'https://newwwwwsave.blogspot.com';
const FEED_URL = `${BLOG_URL}/feeds/posts/default?alt=json&max-results=50`;

let allPosts = [];
let allCategories = new Set();
let currentPage = 1;
const postsPerPage = 9;

// Fetch all posts
async function fetchAllPosts() {
    try {
        const response = await fetch(FEED_URL);
        const data = await response.json();
        allPosts = parseBloggerPosts(data);
        extractCategories();
        renderNavigation();
        return allPosts;
    } catch (error) {
        console.error('Error fetching posts:', error);
        return [];
    }
}

function parseBloggerPosts(feed) {
    const entries = feed.feed.entry || [];
    return entries.map(entry => {
        const title = entry.title.$t;
        const content = entry.content.$t;
        const published = entry.published.$t;
        const link = entry.link.find(l => l.rel === 'alternate').href;
        
        // Extract image from content
        const imgMatch = content.match(/<img[^>]+src="([^">]+)"/);
        const image = imgMatch ? imgMatch[1] : 'https://via.placeholder.com/400x250?text=News+Image';
        
        // Extract labels/categories
        const categories = entry.category ? entry.category.map(cat => cat.term) : [];
        
        // Create short description (strip HTML)
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = content;
        const text = tempDiv.textContent || tempDiv.innerText;
        const description = text.substring(0, 150) + '...';
        
        return {
            title,
            description,
            image,
            published,
            link,
            categories,
            date: new Date(published).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
        };
    });
}

function extractCategories() {
    allCategories.clear();
    allPosts.forEach(post => {
        post.categories.forEach(cat => {
            allCategories.add(cat);
        });
    });
}

function renderNavigation() {
    const menu = document.getElementById('categoryMenu');
    if (!menu) return;
    
    const categoryItems = Array.from(allCategories).map(cat => 
        `<li><a href="category.html?label=${encodeURIComponent(cat)}">${cat}</a></li>`
    ).join('');
    
    menu.innerHTML = `<li><a href="index.html" class="${window.location.pathname.includes('index') || window.location.pathname === '/' ? 'active-nav' : ''}"><i class="fas fa-home"></i> Home</a></li>${categoryItems}`;
}

function renderPosts(posts, containerId, page = 1) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const start = (page - 1) * postsPerPage;
    const paginatedPosts = posts.slice(start, start + postsPerPage);
    
    if (paginatedPosts.length === 0) {
        container.innerHTML = '<div class="loader-wrapper"><p>No posts found.</p></div>';
        return;
    }
    
    const postsHTML = paginatedPosts.map(post => `
        <article class="news-card">
            <img src="${post.image}" alt="${post.title}" class="card-image" loading="lazy">
            <div class="card-content">
                <span class="card-category">${post.categories[0] || 'General'}</span>
                <h2 class="card-title">${escapeHtml(post.title)}</h2>
                <p class="card-description">${escapeHtml(post.description)}</p>
                <div class="card-meta">
                    <span><i class="far fa-calendar-alt"></i> ${post.date}</span>
                    <span><i class="far fa-folder"></i> ${post.categories.length} tags</span>
                </div>
                <a href="${post.link}" target="_blank" class="read-more">Read More <i class="fas fa-arrow-right"></i></a>
            </div>
        </article>
    `).join('');
    
    container.innerHTML = postsHTML;
    
    // Render pagination if needed
    const totalPages = Math.ceil(posts.length / postsPerPage);
    if (totalPages > 1 && containerId === 'dynamicContent') {
        renderPagination(totalPages, page, posts);
    }
}

function renderPagination(totalPages, currentPage, posts) {
    const paginationContainer = document.getElementById('paginationContainer');
    if (!paginationContainer) return;
    
    let paginationHTML = '<div class="pagination-container">';
    if (currentPage > 1) {
        paginationHTML += `<button class="pagination-btn" data-page="${currentPage - 1}"><i class="fas fa-chevron-left"></i> Previous</button>`;
    }
    paginationHTML += `<span style="padding: 10px;">Page ${currentPage} of ${totalPages}</span>`;
    if (currentPage < totalPages) {
        paginationHTML += `<button class="pagination-btn" data-page="${currentPage + 1}">Next <i class="fas fa-chevron-right"></i></button>`;
    }
    paginationHTML += '</div>';
    paginationContainer.innerHTML = paginationHTML;
    
    document.querySelectorAll('.pagination-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const page = parseInt(btn.dataset.page);
            currentPage = page;
            renderPosts(posts, 'dynamicContent', page);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });
}

function renderSidebar() {
    const sidebar = document.getElementById('sidebarWidgets');
    if (!sidebar) return;
    
    const recentPosts = allPosts.slice(0, 5);
    const recentHTML = `
        <div class="sidebar-widget">
            <h3><i class="fas fa-clock"></i> Recent Posts</h3>
            ${recentPosts.map(post => `
                <div class="recent-post-item">
                    <img src="${post.image}" class="recent-post-img" alt="${post.title}">
                    <div>
                        <a href="${post.link}" target="_blank" class="recent-post-title">${escapeHtml(post.title)}</a>
                        <div class="recent-post-date">${post.date}</div>
                    </div>
                </div>
            `).join('')}
        </div>
        <div class="sidebar-widget">
            <h3><i class="fas fa-tags"></i> Top Categories</h3>
            <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                ${Array.from(allCategories).slice(0, 10).map(cat => `<a href="category.html?label=${encodeURIComponent(cat)}" style="background: var(--accent-color); color: white; padding: 5px 12px; border-radius: 20px; text-decoration: none; font-size: 13px;">${cat}</a>`).join('')}
            </div>
        </div>
    `;
    sidebar.innerHTML = recentHTML;
}

async function loadBreakingNews() {
    if (allPosts.length > 0) {
        const headlines = allPosts.slice(0, 5).map(p => p.title).join(' • ');
        const ticker = document.getElementById('tickerText');
        if (ticker) ticker.textContent = headlines;
    }
}

async function handleCategoryPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const label = urlParams.get('label');
    
    if (label) {
        const filteredPosts = allPosts.filter(post => post.categories.includes(label));
        document.getElementById('categoryTitle').innerHTML = `<i class="fas fa-tag"></i> Category: ${label}`;
        renderPosts(filteredPosts, 'dynamicContent', 1);
    } else {
        window.location.href = 'index.html';
    }
}

function handleHomePage() {
    renderPosts(allPosts, 'dynamicContent', 1);
}

function escapeHtml(str) {
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Dark Mode
function initDarkMode() {
    const toggle = document.getElementById('darkModeToggle');
    const isDark = localStorage.getItem('darkMode') === 'true';
    if (isDark) document.body.classList.add('dark-mode');
    toggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
    });
}

// Search Functionality
function initSearch() {
    const searchBtn = document.getElementById('searchToggleBtn');
    const modal = document.getElementById('searchModal');
    const closeBtn = document.querySelector('.close-search');
    const searchInput = document.getElementById('searchInput');
    const resultsDiv = document.getElementById('searchResults');
    
    searchBtn.addEventListener('click', () => modal.classList.add('active'));
    closeBtn.addEventListener('click', () => modal.classList.remove('active'));
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });
    
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        if (query.length < 2) { resultsDiv.innerHTML = ''; return; }
        const filtered = allPosts.filter(p => p.title.toLowerCase().includes(query) || p.description.toLowerCase().includes(query));
        resultsDiv.innerHTML = filtered.map(p => `<div style="padding: 12px; border-bottom: 1px solid var(--border-color);"><a href="${p.link}" target="_blank" style="text-decoration: none; color: var(--accent-color);">${escapeHtml(p.title)}</a><div style="font-size: 12px; color: var(--text-secondary);">${p.date}</div></div>`).join('');
        if (filtered.length === 0) resultsDiv.innerHTML = '<p>No results found.</p>';
    });
}

// Mobile Menu
function initMobileMenu() {
    const btn = document.getElementById('mobileMenuBtn');
    const nav = document.querySelector('.nav-menu');
    if (btn && nav) {
        btn.addEventListener('click', () => nav.classList.toggle('active'));
    }
}

// Initialize
async function init() {
    await fetchAllPosts();
    renderSidebar();
    loadBreakingNews();
    
    if (window.location.pathname.includes('category.html')) {
        await handleCategoryPage();
    } else {
        handleHomePage();
    }
    
    initDarkMode();
    initSearch();
    initMobileMenu();
    
    // About/Contact modals
    document.getElementById('aboutLink')?.addEventListener('click', (e) => { e.preventDefault(); alert('NewsPortal - Dynamic Blogger CMS News Website. All rights reserved.'); });
    document.getElementById('contactLink')?.addEventListener('click', (e) => { e.preventDefault(); alert('Contact: news@newspotal.com'); });
}

init();