document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') {
    window.location.href = 'index.html';
    return;
  }

  const adminHeaders = {
    'Content-Type': 'application/json',
    'x-user-role': user.role,
  };

  const form = document.getElementById('court-form');
  const formTitle = document.getElementById('form-title');
  const submitBtn = document.getElementById('submit-court-btn');
  const cancelEditBtn = document.getElementById('cancel-edit-btn');
  const alertBox = document.getElementById('admin-alert');
  const courtsBody = document.getElementById('admin-courts-body');
  const bookingsBody = document.getElementById('admin-bookings-body');

  let editingId = null;
  let courtsCache = [];

  function showAlert(msg, isSuccess = true) {
    alertBox.className = `alert-box ${isSuccess ? 'alert-success' : 'alert-error'}`;
    alertBox.textContent = msg;
    alertBox.style.display = 'block';
  }

  async function loadAllCourts() {
    const res = await fetch(`${API_BASE}/courts`);
    const courts = await res.json();
    courtsCache = Array.isArray(courts) ? courts : [];

    courtsBody.innerHTML = courtsCache
      .map(
        (c) => `
      <tr>
        <td><strong>${c.name}</strong></td>
        <td style="text-transform:capitalize;">${c.sport}</td>
        <td>${c.area}</td>
        <td>${c.type}</td>
        <td>${c.pricePerHour} EGP</td>
        <td>
          <button class="btn-outline" style="padding:6px 12px; font-size:0.8rem;" onclick="startEditById('${c._id}')">Edit</button>
          <button class="btn-danger" style="padding:6px 12px; font-size:0.8rem; margin-left:6px;" onclick="deleteCourt('${c._id}')">Delete</button>
        </td>
      </tr>
    `
      )
      .join('');
  }

  async function loadAllBookings() {
    const res = await fetch(`${API_BASE}/bookings`);
    const bookings = await res.json();

    if (!bookings.length) {
      bookingsBody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--text-secondary);">No bookings yet.</td></tr>';
      return;
    }

    bookingsBody.innerHTML = bookings
      .map(
        (b) => `
      <tr>
        <td>${b.playerName}</td>
        <td>${b.phone}</td>
        <td>${b.courtId ? b.courtId.name : 'Deleted Court'}</td>
        <td>${b.pitchType || (b.courtId ? b.courtId.type : 'Standard')}</td>
        <td>${b.date}</td>
        <td>${b.timeSlot}</td>
        <td>
          ${b.hours} hr(s)
          ${b.status === 'cancelled' ? `<br><small style="color:#ef4444;">Cancelled: ${b.cancellationReason}</small>` : ''}
        </td>
        <td>
          <button class="btn-danger" style="padding:6px 12px; font-size:0.8rem;" onclick="deleteBooking('${b._id}')">Delete</button>
        </td>
      </tr>
    `
      )
      .join('');
  }

  window.deleteBooking = async (id) => {
    if (!confirm('Are you sure you want to delete this booking?')) return;
    try {
      const res = await fetch(`${API_BASE}/bookings/${id}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete booking');
      showAlert('🗑️ Booking deleted successfully.');
      loadAllBookings();
    } catch (err) {
      showAlert(`❌ ${err.message}`, false);
    }
  };

  window.startEditById = (id) => {
    const court = courtsCache.find((item) => String(item._id) === String(id));
    if (!court) {
      showAlert('❌ Could not find court data to edit.', false);
      return;
    }
    window.startEdit(court);
  };

  window.startEdit = (court) => {
    editingId = court._id;
    formTitle.textContent = `Edit Court: ${court.name}`;
    submitBtn.textContent = 'Update Court';
    cancelEditBtn.style.display = 'inline-flex';

    document.getElementById('name').value = court.name;
    document.getElementById('sport').value = court.sport;
    document.getElementById('area').value = court.area;
    document.getElementById('type').value = court.type;
    document.getElementById('pricePerHour').value = court.pricePerHour;
    document.getElementById('address').value = court.address;
    document.getElementById('googleMapsUrl').value = court.googleMapsUrl || '';
    document.getElementById('amenities').value = (court.amenities || []).join(', ');
    document.getElementById('images').value = (court.images || []).join(', ');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  cancelEditBtn.addEventListener('click', () => {
    editingId = null;
    form.reset();
    formTitle.textContent = 'Add New Court';
    submitBtn.textContent = 'Save Court';
    cancelEditBtn.style.display = 'none';
  });

  window.deleteCourt = async (id) => {
    if (!confirm('Are you sure you want to delete this court?')) return;
    try {
      const res = await fetch(`${API_BASE}/courts/${id}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      showAlert('🗑️ Court deleted successfully.');
      loadAllCourts();
    } catch (err) {
      showAlert(`❌ ${err.message}`, false);
    }
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: document.getElementById('name').value.trim(),
      sport: document.getElementById('sport').value,
      area: document.getElementById('area').value.trim(),
      type: document.getElementById('type').value.trim(),
      pricePerHour: Number(document.getElementById('pricePerHour').value),
      address: document.getElementById('address').value.trim(),
      googleMapsUrl: document.getElementById('googleMapsUrl').value.trim(),
      amenities: document
        .getElementById('amenities')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      images: document
        .getElementById('images')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const url = editingId ? `${API_BASE}/courts/${editingId}` : `${API_BASE}/courts`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: adminHeaders,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Operation failed');

      showAlert(editingId ? '✅ Court updated successfully!' : '✅ New court added successfully!');
      cancelEditBtn.click();
      loadAllCourts();
    } catch (err) {
      showAlert(`❌ ${err.message}`, false);
    }
  });

  loadAllCourts();
  loadAllBookings();
});
