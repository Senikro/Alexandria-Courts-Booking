document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('courts-list');
  const sport = grid.getAttribute('data-sport'); // 'football' or 'padel'
  const areaButtons = document.querySelectorAll('[data-area]');
  const typeSelect = document.getElementById('type-filter');
  const searchInput = document.getElementById('search-input');

  let currentArea = '';
  let currentType = '';
  let allFetchedCourts = [];

  async function loadCourts() {
    grid.innerHTML = '<p>Loading courts...</p>';
    const params = new URLSearchParams({ sport });
    if (currentArea) params.append('area', currentArea);
    if (currentType) params.append('type', currentType);

    try {
      const res = await fetch(`${API_BASE}/courts?${params.toString()}`);
      allFetchedCourts = await res.json();
      renderFiltered();
    } catch (err) {
      grid.innerHTML = '<p style="color:#ef4444;">Error loading courts from API.</p>';
    }
  }

  function renderFiltered() {
    const query = (searchInput?.value || '').trim().toLowerCase();
    const filtered = allFetchedCourts.filter((c) =>
      c.name.toLowerCase().includes(query) || c.address.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
      grid.innerHTML = '<p>No courts match your filter criteria.</p>';
      return;
    }
    grid.innerHTML = filtered.map(createCourtCardHTML).join('');
  }

  areaButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      areaButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentArea = btn.getAttribute('data-area');
      loadCourts();
    });
  });

  if (typeSelect) {
    typeSelect.addEventListener('change', (e) => {
      currentType = e.target.value;
      loadCourts();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', renderFiltered);
  }

  loadCourts();
});
