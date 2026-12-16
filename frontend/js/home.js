document.addEventListener('DOMContentLoaded', async () => {
  const featuredContainer = document.getElementById('featured-courts');
  const heroImg = document.getElementById('hero-featured-img');

  try {
    const res = await fetch(`${API_BASE}/courts`);
    const courts = await res.json();

    if (Array.isArray(courts) && courts.length > 0) {
      // Sort by rating descending and pick top 3 football + top 3 padel
      const football = courts
        .filter((c) => c.sport === 'football')
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))
        .slice(0, 3);

      const padel = courts
        .filter((c) => c.sport === 'padel')
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))
        .slice(0, 3);

      const featured = [...football, ...padel];

      if (heroImg && padel[0]?.images?.[0]) {
        heroImg.src = padel[0].images[0];
      }

      featuredContainer.innerHTML = featured.map(createCourtCardHTML).join('');
    } else {
      featuredContainer.innerHTML = '<p>No courts found in database.</p>';
    }
  } catch (err) {
    featuredContainer.innerHTML = '<p style="color:#ef4444;">Failed to load courts. Make sure the backend server is running.</p>';
  }

  // FAQ Accordion
  document.querySelectorAll('.faq-item').forEach((item) => {
    item.addEventListener('click', () => {
      item.classList.toggle('open');
    });
  });
});
