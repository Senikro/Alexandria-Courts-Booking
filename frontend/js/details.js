document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const courtId = params.get('id');
  const currentUser = getCurrentUser();

  const sliderImg = document.getElementById('slider-img');
  const sliderCounter = document.getElementById('slider-counter');
  const prevBtn = document.getElementById('prev-slide');
  const nextBtn = document.getElementById('next-slide');

  const playerNameInput = document.getElementById('playerName');
  const phoneInput = document.getElementById('phone');
  const dateInput = document.getElementById('date');
  const timeSlotSelect = document.getElementById('timeSlot');
  const pitchTypeSelect = document.getElementById('pitchType');
  const hoursSelect = document.getElementById('hours');
  const totalCostPreview = document.getElementById('total-cost-preview');
  const courtPriceEl = document.getElementById('court-price');

  if (currentUser) {
    playerNameInput.value = currentUser.name || '';
    phoneInput.value = currentUser.phone || '';
  }

  let images = [];
  let currentIndex = 0;
  let currentCourt = null;
  let allBookings = [];
  let pitchPrices = {};

  function updateSlider() {
    if (images.length === 0) return;
    sliderImg.src = images[currentIndex];
    sliderCounter.textContent = `${currentIndex + 1} / ${images.length}`;
  }

  prevBtn.addEventListener('click', () => {
    currentIndex = (currentIndex - 1 + images.length) % images.length;
    updateSlider();
  });

  nextBtn.addEventListener('click', () => {
    currentIndex = (currentIndex + 1) % images.length;
    updateSlider();
  });

  function getTodayLocalString() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  const todayStr = getTodayLocalString();
  dateInput.min = todayStr;
  dateInput.value = todayStr;

  function formatHourLabel(hour) {
    const period = hour >= 12 ? 'PM' : 'AM';
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${String(h12).padStart(2, '0')}:00 ${period}`;
  }

  function updatePriceDisplay() {
    const selectedType = pitchTypeSelect.value;
    const rate = pitchPrices[selectedType] || currentCourt?.pricePerHour || 0;
    const hrs = Number(hoursSelect.value) || 2;

    courtPriceEl.innerHTML = `${rate} EGP <span>/ hour (${selectedType})</span>`;
    totalCostPreview.textContent = `Total Price: ${rate * hrs} EGP (${rate} EGP/hr × ${hrs} hrs)`;
  }

  function populateTimeSlots() {
    const selectedDate = dateInput.value;
    const selectedPitch = pitchTypeSelect.value;
    const selectedDuration = Number(hoursSelect.value) || 2;
    const now = new Date();
    const isToday = selectedDate === getTodayLocalString();
    const currentHour = now.getHours();

    // Only count active (non-cancelled) bookings
    const bookedHours = new Set();
    allBookings.forEach((b) => {
      if (b.status === 'cancelled') return;
      const bCourtId = b.courtId?._id || b.courtId;
      if (
        bCourtId === courtId &&
        b.date === selectedDate &&
        (b.pitchType || currentCourt?.type) === selectedPitch
      ) {
        const start = parseInt(b.timeSlot.split(':')[0], 10);
        const dur = b.hours || 2;
        for (let i = 0; i < dur; i++) {
          bookedHours.add(start + i);
        }
      }
    });

    timeSlotSelect.innerHTML = '';
    let firstAvailableSet = false;

    for (let h = 0; h < 24; h += 2) {
      const slotValue = `${String(h).padStart(2, '0')}:00`;
      const isPastHour = isToday && h <= currentHour;
      const exceedsDay = h + selectedDuration > 24;

      let overlapsBooked = false;
      for (let i = 0; i < selectedDuration; i++) {
        if (bookedHours.has(h + i)) {
          overlapsBooked = true;
          break;
        }
      }

      const option = document.createElement('option');
      option.value = slotValue;

      if (isPastHour) {
        option.disabled = true;
        option.textContent = `${formatHourLabel(h)} — Passed`;
      } else if (exceedsDay) {
        option.disabled = true;
        option.textContent = `${formatHourLabel(h)} — Exceeds ${selectedDuration}h limit`;
      } else if (overlapsBooked) {
        option.disabled = true;
        option.textContent = `${formatHourLabel(h)} — Booked ❌`;
      } else {
        option.textContent = `${formatHourLabel(h)} — Available ✅`;
        if (!firstAvailableSet) {
          option.selected = true;
          firstAvailableSet = true;
        }
      }

      timeSlotSelect.appendChild(option);
    }

    if (!firstAvailableSet) {
      const noOpt = document.createElement('option');
      noOpt.value = '';
      noOpt.disabled = true;
      noOpt.selected = true;
      noOpt.textContent = 'No available slots left for this date/duration';
      timeSlotSelect.appendChild(noOpt);
    }
  }

  async function refreshBookings() {
    try {
      const res = await fetch(`${API_BASE}/bookings`);
      if (res.ok) {
        allBookings = await res.json();
      }
    } catch (_) {}
  }

  if (!courtId) {
    document.getElementById('court-name').textContent = 'Invalid Court ID';
    return;
  }

  try {
    const [courtRes] = await Promise.all([
      fetch(`${API_BASE}/courts/${courtId}`),
      refreshBookings(),
    ]);

    if (!courtRes.ok) throw new Error('Court not found');
    const court = await courtRes.json();
    currentCourt = court;

    images = court.images || [];
    updateSlider();

    document.getElementById('court-sport-badge').textContent = `${court.sport.toUpperCase()} • ${court.type}`;
    document.getElementById('court-name').textContent = court.name;
    document.getElementById('court-area').textContent = `📍 ${court.area}, Alexandria`;
    document.getElementById('court-address').textContent = court.address;
    document.getElementById('court-rating').textContent = `★ ${court.rating || 4.5} Rating`;

    pitchTypeSelect.innerHTML = '';
    if (court.type.includes('5v5') && court.type.includes('7v7')) {
      const secondMatch = court.type.match(/\((\d+)\s*EGP\)/i);
      const price5v5 = court.pricePerHour;
      const price7v7 = secondMatch ? Number(secondMatch[1]) : court.pricePerHour + 100;

      pitchPrices = {
        '5v5': price5v5,
        '7v7': price7v7,
      };

      pitchTypeSelect.innerHTML = `
        <option value="5v5">5v5 (خماسي) — ${price5v5} EGP/hr</option>
        <option value="7v7">7v7 (سباعي) — ${price7v7} EGP/hr</option>
      `;
    } else {
      pitchPrices = { [court.type]: court.pricePerHour };
      pitchTypeSelect.innerHTML = `<option value="${court.type}">${court.type} — ${court.pricePerHour} EGP/hr</option>`;
    }

    const mapsBtn = document.getElementById('google-maps-btn');
    if (court.googleMapsUrl) {
      mapsBtn.href = court.googleMapsUrl;
    } else {
      mapsBtn.style.display = 'none';
    }

    const amenitiesEl = document.getElementById('court-amenities');
    amenitiesEl.innerHTML = (court.amenities || [])
      .map((a) => `<span class="amenity-pill" style="font-size:0.88rem; padding:6px 14px;">✓ ${a}</span>`)
      .join('');

    populateTimeSlots();
    updatePriceDisplay();
  } catch (err) {
    document.getElementById('court-name').textContent = 'Court not found';
  }

  dateInput.addEventListener('change', () => {
    if (dateInput.value < getTodayLocalString()) {
      dateInput.value = getTodayLocalString();
    }
    populateTimeSlots();
  });

  pitchTypeSelect.addEventListener('change', () => {
    populateTimeSlots();
    updatePriceDisplay();
  });

  hoursSelect.addEventListener('change', () => {
    populateTimeSlots();
    updatePriceDisplay();
  });

  const bookingForm = document.getElementById('booking-form');
  const alertBox = document.getElementById('booking-alert');

  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.style.display = 'none';

    if (!timeSlotSelect.value) {
      alertBox.className = 'alert-box alert-error';
      alertBox.textContent = '❌ Please select an available time slot.';
      alertBox.style.display = 'block';
      return;
    }

    const payload = {
      courtId,
      userId: currentUser ? currentUser.id : null,
      pitchType: pitchTypeSelect.value,
      playerName: playerNameInput.value.trim(),
      phone: phoneInput.value.trim(),
      date: dateInput.value,
      timeSlot: timeSlotSelect.value,
      hours: Number(hoursSelect.value),
    };

    try {
      const res = await fetch(`${API_BASE}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Booking failed');
      }

      alertBox.className = 'alert-box alert-success';
      alertBox.innerHTML = `✅ Booking Confirmed! ${payload.pitchType} on ${payload.date} at ${payload.timeSlot} (${payload.hours} hrs) is reserved. <a href="my-bookings.html" style="text-decoration:underline; margin-left:6px;">View My Bookings →</a>`;
      alertBox.style.display = 'block';

      await refreshBookings();
      populateTimeSlots();
    } catch (err) {
      alertBox.className = 'alert-box alert-error';
      alertBox.textContent = `❌ ${err.message}`;
      alertBox.style.display = 'block';
    }
  });
});
