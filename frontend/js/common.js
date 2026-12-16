const API_BASE = 'http://localhost:5000/api';

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('alexpitch-user'));
  } catch (_) {
    return null;
  }
}

function logoutUser() {
  localStorage.removeItem('alexpitch-user');
  window.location.href = 'login.html';
}

(function enforceAuthAndRoles() {
  const path = window.location.pathname.toLowerCase();
  const isLoginPage = path.endsWith('login.html');
  const isManagePage = path.endsWith('manage.html');
  const user = getCurrentUser();

  if (!user && !isLoginPage) {
    window.location.href = 'login.html';
    return;
  }

  if (user && isManagePage && user.role !== 'admin') {
    window.location.href = 'index.html';
  }
})();

(function initTheme() {
  const savedTheme = localStorage.getItem('alexpitch-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
})();

document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();

  // Automatically add "My Bookings" link right next to "Padel Courts" in every navbar
  const navLinks = document.querySelector('.nav-links');
  if (user && navLinks && !navLinks.querySelector('a[href="my-bookings.html"]')) {
    const padelLink = navLinks.querySelector('a[href="padel.html"]');
    const myBookingsLi = document.createElement('li');
    const isCurrent = window.location.pathname.toLowerCase().endsWith('my-bookings.html');
    myBookingsLi.innerHTML = `<a href="my-bookings.html" class="${isCurrent ? 'active' : ''}">My Bookings</a>`;

    if (padelLink && padelLink.parentElement) {
      padelLink.parentElement.insertAdjacentElement('afterend', myBookingsLi);
    } else {
      navLinks.appendChild(myBookingsLi);
    }
  }

  // Hide Manage link in navbar & footer if user is not an admin
  if (user && user.role !== 'admin') {
    document.querySelectorAll('a[href="manage.html"]').forEach((link) => {
      const parentLi = link.closest('li');
      if (parentLi) {
        parentLi.style.display = 'none';
      } else {
        link.style.display = 'none';
      }
    });
  }

  // Inject User Badge & Logout button in Navbar
  const navActions = document.querySelector('.nav-actions');
  if (user && navActions) {
    const roleBadge = user.role === 'admin' ? '🛡️ Admin' : '⚽ Player';
    const userBadge = document.createElement('span');
    userBadge.style.cssText = 'font-size:0.82rem; font-weight:600; color:var(--text-secondary); padding:6px 10px; border-radius:8px; background:var(--bg-card); border:1px solid var(--border-color);';
    userBadge.textContent = `${roleBadge}: ${user.name}`;

    const logoutBtn = document.createElement('button');
    logoutBtn.className = 'btn-outline';
    logoutBtn.style.cssText = 'padding:7px 14px; font-size:0.82rem;';
    logoutBtn.textContent = 'Logout';
    logoutBtn.addEventListener('click', logoutUser);

    navActions.prepend(userBadge);
    navActions.appendChild(logoutBtn);
  }

  // Theme Toggle
  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    const updateLabel = () => {
      const current = document.documentElement.getAttribute('data-theme');
      toggleBtn.innerHTML = current === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
    };
    updateLabel();

    toggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('alexpitch-theme', next);
      updateLabel();
    });
  }
});

function createCourtCardHTML(court) {
  const imgSrc = (court.images && court.images.length > 0) ? court.images[0] : '/football_images/court1.1.jpg';
  const amenitiesHTML = (court.amenities || [])
    .slice(0, 3)
    .map((item) => `<span class="amenity-pill">${item}</span>`)
    .join('');

  return `
    <article class="court-card">
      <a href="court-details.html?id=${court._id}" class="court-card-img">
        <img src="${imgSrc}" alt="${court.name}" loading="lazy" />
        <span class="badge-sport">${court.sport} • ${court.type}</span>
        <span class="badge-rating">★ ${court.rating || 4.5}</span>
      </a>
      <div class="court-card-body">
        <div class="court-area">📍 ${court.area}, Alexandria</div>
        <h3><a href="court-details.html?id=${court._id}">${court.name}</a></h3>
        <p class="court-address">${court.address}</p>
        <div class="amenities-row">${amenitiesHTML}</div>
        <div class="court-card-footer">
          <div class="price-tag">${court.pricePerHour} EGP <span>/ hr</span></div>
          <a href="court-details.html?id=${court._id}" class="btn-primary" style="padding: 8px 16px; font-size: 0.85rem;">Book Now</a>
        </div>
      </div>
    </article>
  `;
}
