document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  if (!user) return;

  const listContainer = document.getElementById('my-bookings-list');
  const alertBox = document.getElementById('my-bookings-alert');

  const cancelModal = document.getElementById('cancel-modal');
  const cancelForm = document.getElementById('cancel-reason-form');
  const reasonSelect = document.getElementById('cancel-reason-select');
  const otherGroup = document.getElementById('other-reason-group');
  const otherText = document.getElementById('other-reason-text');
  const closeModalBtn = document.getElementById('close-modal-btn');

  let bookingToCancelId = null;

  function showAlert(msg, isSuccess = true) {
    alertBox.className = `alert-box ${isSuccess ? 'alert-success' : 'alert-error'}`;
    alertBox.textContent = msg;
    alertBox.style.display = 'block';
  }

  function formatHourLabel(timeSlot) {
    const h = parseInt(timeSlot.split(':')[0], 10);
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(h12).padStart(2, '0')}:00 ${period}`;
  }

  function isFutureBooking(dateStr, timeSlot) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const h = parseInt(timeSlot.split(':')[0], 10);
    const slotTime = new Date(y, m - 1, d, h, 0, 0);
    return slotTime > new Date();
  }

  async function loadMyBookings() {
    listContainer.innerHTML = '<p>Loading your bookings...</p>';
    const params = new URLSearchParams();
    if (user.id) params.append('userId', user.id);
    if (user.phone) params.append('phone', user.phone);

    try {
      const res = await fetch(`${API_BASE}/bookings?${params.toString()}`);
      const bookings = await res.json();

      if (!Array.isArray(bookings) || bookings.length === 0) {
        listContainer.innerHTML = `
          <div class="booking-item-card" style="grid-column: 1 / -1; text-align:center; padding:40px;">
            <h3>No Reservations Found</h3>
            <p style="color:var(--text-secondary);">You haven't booked any courts yet. Explore our pitches and reserve your match!</p>
            <div style="margin-top:12px;">
              <a href="football.html" class="btn-primary">Browse Football</a>
              <a href="padel.html" class="btn-outline" style="margin-left:8px;">Browse Padel</a>
            </div>
          </div>
        `;
        return;
      }

      listContainer.innerHTML = bookings
        .map((b) => {
          const court = b.courtId;
          const isCancelled = b.status === 'cancelled';
          const canCancel = !isCancelled && isFutureBooking(b.date, b.timeSlot);

          return `
            <article class="booking-item-card">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="color:var(--accent-gold); font-size:0.82rem; font-weight:700;">
                  ${court ? `${court.sport.toUpperCase()} • ${court.area}` : 'COURT'}
                </span>
                <span class="status-pill ${isCancelled ? 'status-cancelled' : 'status-confirmed'}">
                  ${isCancelled ? 'Cancelled' : 'Confirmed'}
                </span>
              </div>

              <h3 style="font-size:1.3rem;">${court ? court.name : 'Court Unavailable'}</h3>

              <div style="color:var(--text-secondary); font-size:0.9rem; display:grid; gap:6px;">
                <div>🏟️ <strong>Format:</strong> ${b.pitchType || (court ? court.type : 'Standard')}</div>
                <div>📅 <strong>Date:</strong> ${b.date}</div>
                <div>⏰ <strong>Time:</strong> ${formatHourLabel(b.timeSlot)} (${b.hours} hrs)</div>
                <div>📞 <strong>Phone:</strong> ${b.phone}</div>
              </div>

              ${
                isCancelled
                  ? `<div style="background:rgba(220,38,38,0.1); border:1px solid rgba(220,38,38,0.3); padding:10px 12px; border-radius:10px; font-size:0.85rem; color:#fca5a5;">
                      <strong>Cancellation Reason:</strong> ${b.cancellationReason || 'Not specified'}
                    </div>`
                  : ''
              }

              ${
                canCancel
                  ? `<button class="btn-danger" style="margin-top:auto; width:100%; padding:10px;" onclick="openCancelModal('${b._id}')">
                      Cancel Booking
                    </button>`
                  : ''
              }
            </article>
          `;
        })
        .join('');
    } catch (err) {
      listContainer.innerHTML = '<p style="color:#ef4444;">Failed to load your bookings.</p>';
    }
  }

  window.openCancelModal = (bookingId) => {
    bookingToCancelId = bookingId;
    cancelForm.reset();
    otherGroup.style.display = 'none';
    otherText.required = false;
    cancelModal.classList.add('open');
  };

  closeModalBtn.addEventListener('click', () => {
    bookingToCancelId = null;
    cancelModal.classList.remove('open');
  });

  reasonSelect.addEventListener('change', () => {
    if (reasonSelect.value === 'Other') {
      otherGroup.style.display = 'block';
      otherText.required = true;
    } else {
      otherGroup.style.display = 'none';
      otherText.required = false;
      otherText.value = '';
    }
  });

  cancelForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!bookingToCancelId) return;

    const selectedReason =
      reasonSelect.value === 'Other' ? otherText.value.trim() : reasonSelect.value;

    if (!selectedReason) {
      alert('Please select or specify a cancellation reason.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/bookings/${bookingToCancelId}/cancel`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: selectedReason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cancellation failed');

      cancelModal.classList.remove('open');
      bookingToCancelId = null;
      showAlert('✅ Booking cancelled. The time slot is now available again.');
      loadMyBookings();
    } catch (err) {
      cancelModal.classList.remove('open');
      showAlert(`❌ ${err.message}`, false);
    }
  });

  loadMyBookings();
});
