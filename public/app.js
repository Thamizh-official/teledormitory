// TeleDormitory Fullstack Client Application - with Home Screen

let currentView = 'home';
let currentFilterStatus = 'all';
let currentFilterBlock = 'all';
let currentFilterFloor = 'all';
let currentStudentId = 'STU101';

let searchQueryRooms = '';
let searchQueryStudents = '';
let searchQueryMaintenance = '';
let searchQueryGatePass = '';
let searchQueryVisitors = '';
let searchQueryOwnerResidents = '';
let ownerResidentFilter = 'all';
let ownerVacantBlockFilter = 'all';

let cachedRooms = [];
let cachedStudents = [];
let cachedOverview = {};
let cachedTickets = [];
let cachedMess = [];
let cachedGatePasses = [];
let cachedAttendance = [];
let cachedVisitors = [];

let occupancyChartInstance = null;
let blockChartInstance = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  fetchFreshData();
});

// Toast notification helper
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const bg = type === 'success' ? 'bg-emerald-600' : (type === 'error' ? 'bg-rose-600' : 'bg-indigo-600');
  const icon = type === 'success' ? 'fa-circle-check' : (type === 'error' ? 'fa-circle-exclamation' : 'fa-bell');

  toast.innerHTML = `
    <div class="${bg} text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-3">
      <i class="fa-solid ${icon} text-lg"></i>
      <span class="text-xs font-semibold">${message}</span>
    </div>
  `;
  toast.classList.remove('translate-y-20', 'opacity-0');
  toast.classList.add('translate-y-0', 'opacity-100');

  setTimeout(() => {
    toast.classList.remove('translate-y-0', 'opacity-100');
    toast.classList.add('translate-y-20', 'opacity-0');
  }, 3500);
}

// Fetch all system data
async function fetchFreshData() {
  try {
    const [resOverview, resRooms, resStudents, resTickets, resMess, resGatePasses, resAttendance, resVisitors] = await Promise.all([
      fetch('/api/overview').then(r => r.json()),
      fetch('/api/rooms').then(r => r.json()),
      fetch('/api/students').then(r => r.json()),
      fetch('/api/maintenance').then(r => r.json()),
      fetch('/api/mess').then(r => r.json()),
      fetch('/api/gatepass').then(r => r.json()),
      fetch('/api/attendance').then(r => r.json()),
      fetch('/api/visitors').then(r => r.json())
    ]);

    cachedOverview = resOverview;
    cachedRooms = resRooms;
    cachedStudents = resStudents;
    cachedTickets = resTickets;
    cachedMess = resMess;
    cachedGatePasses = resGatePasses;
    cachedAttendance = resAttendance;
    cachedVisitors = resVisitors;

    updateHomeStats();
    renderRooms();
    renderStudentsTable();
    renderMaintenanceTable();
    renderMessMenu();
    renderGatePassTable();
    renderAttendanceGrid();
    renderVisitorsTable();
    populateStudentSelector();
    loadStudentProfile(currentStudentId);
    updateOwnerAnalytics();
  } catch (err) {
    console.error('Error fetching data:', err);
    showToast('Failed to connect to backend server', 'error');
  }
}

// Navigation between views: home, rooms, student, manager, owner, mess
function navigateTo(view) {
  currentView = view;

  // Update navbar button styles
  ['home', 'rooms', 'student', 'manager', 'owner', 'mess'].forEach(v => {
    const btn = document.getElementById(`nav-btn-${v}`);
    const section = document.getElementById(`view-${v}`);
    if (btn) {
      if (v === view) {
        btn.classList.add('active', 'bg-white', 'text-slate-900', 'font-bold');
        btn.classList.remove('text-indigo-200');
      } else {
        btn.classList.remove('active', 'bg-white', 'text-slate-900', 'font-bold');
        btn.classList.add('text-indigo-200');
      }
    }
    if (section) {
      section.classList.toggle('hidden', v !== view);
    }
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (view === 'owner') {
    setTimeout(renderOwnerCharts, 100);
  }
}

// Subtab switcher in Warden Desk
function switchWardenSubTab(subtab) {
  ['students', 'maintenance', 'gatepass', 'attendance', 'visitors'].forEach(t => {
    const btn = document.getElementById(`wtab-${t}`);
    const section = document.getElementById(`wsub-${t}`);
    if (btn && section) {
      if (t === subtab) {
        btn.classList.add('active', 'bg-indigo-50', 'text-indigo-900', 'font-bold');
        btn.classList.remove('text-slate-600');
        section.classList.remove('hidden');
      } else {
        btn.classList.remove('active', 'bg-indigo-50', 'text-indigo-900', 'font-bold');
        btn.classList.add('text-slate-600');
        section.classList.add('hidden');
      }
    }
  });
}

// Update Home Screen Live Metrics & Announcements
function updateHomeStats() {
  const { kpis, announcements } = cachedOverview;
  if (!kpis) return;

  const occupantsEl = document.getElementById('home-stat-occupants');
  const rateEl = document.getElementById('home-stat-rate');
  const vacantEl = document.getElementById('home-stat-vacant');
  const maintEl = document.getElementById('home-stat-maint');
  const pendingEl = document.getElementById('home-stat-pending');

  if (occupantsEl) occupantsEl.textContent = kpis.totalOccupants;
  if (rateEl) rateEl.textContent = `${kpis.occupancyRate}%`;
  if (vacantEl) vacantEl.textContent = kpis.vacantBeds;
  if (maintEl) maintEl.textContent = kpis.maintenanceCount;
  if (pendingEl) pendingEl.textContent = kpis.unallocatedStudentsCount;

  // Unallocated banner
  const banner = document.getElementById('unallocated-banner');
  if (banner) {
    if (kpis.unallocatedStudentsCount > 0) {
      banner.classList.remove('hidden');
      document.getElementById('unallocated-summary-text').textContent = 
        `${kpis.unallocatedStudentsCount} student(s) currently registered online awaiting room assignment.`;
    } else {
      banner.classList.add('hidden');
    }
  }

  // Room status badges
  const cAll = document.getElementById('count-all');
  const cAvail = document.getElementById('count-available');
  const cOcc = document.getElementById('count-occupied');
  const cMaint = document.getElementById('count-maintenance');

  if (cAll) cAll.textContent = cachedRooms.length;
  if (cAvail) cAvail.textContent = cachedRooms.filter(r => r.availableBeds > 0 && r.status !== 'maintenance').length;
  if (cOcc) cOcc.textContent = cachedRooms.filter(r => r.status === 'occupied').length;
  if (cMaint) cMaint.textContent = cachedRooms.filter(r => r.status === 'maintenance').length;

  // Announcements on Home screen
  const annContainer = document.getElementById('home-announcements-list');
  if (annContainer && announcements) {
    annContainer.innerHTML = '';
    announcements.forEach(ann => {
      annContainer.innerHTML += `
        <div class="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-start justify-between gap-3">
          <div>
            <h4 class="text-xs font-bold text-slate-900">${ann.title}</h4>
            <p class="text-[11px] text-slate-600 mt-0.5">${ann.content}</p>
            <p class="text-[10px] text-slate-400 mt-1">${ann.date} • ${ann.author}</p>
          </div>
          <span class="text-xs text-indigo-500"><i class="fa-solid fa-bell"></i></span>
        </div>
      `;
    });
  }
}

// Filter Rooms by Status / Block / Floor
function filterRoomsStatus(status) {
  currentFilterStatus = status;
  ['all', 'available', 'occupied', 'maintenance'].forEach(s => {
    const btn = document.getElementById(`filter-${s}`);
    if (btn) {
      if (s === status) btn.classList.add('active');
      else btn.classList.remove('active');
    }
  });
  renderRooms();
}

function selectBlock(block) {
  currentFilterBlock = block;
  const blocks = [
    { key: 'all', id: 'btn-block-all' },
    { key: 'Block A', id: 'btn-block-a' },
    { key: 'Block B', id: 'btn-block-b' },
    { key: 'Block C', id: 'btn-block-c' }
  ];
  blocks.forEach(b => {
    const el = document.getElementById(b.id);
    if (!el) return;
    if (b.key === block) {
      el.classList.add('active', 'bg-white', 'shadow-sm');
    } else {
      el.classList.remove('active', 'bg-white', 'shadow-sm');
    }
  });
  renderRooms();
}

function filterRoomsBlock(block) {
  selectBlock(block);
}

function handleRoomSearch(val) {
  searchQueryRooms = (val || '').trim().toLowerCase();
  renderRooms();
}

function filterRoomsFloor(floor) {
  currentFilterFloor = floor;
  renderRooms();
}

// Render Room Cards (Filtered across 62 rooms)
function renderRooms() {
  const grid = document.getElementById('rooms-grid');
  if (!grid) return;
  grid.innerHTML = '';

  let filtered = cachedRooms;

  if (currentFilterBlock !== 'all') {
    filtered = filtered.filter(r => r.block.toLowerCase().includes(currentFilterBlock.toLowerCase()));
  }

  if (currentFilterFloor !== 'all') {
    filtered = filtered.filter(r => String(r.floor) === String(currentFilterFloor));
  }

  if (currentFilterStatus === 'available') {
    filtered = filtered.filter(r => r.availableBeds > 0 && r.status !== 'maintenance');
  } else if (currentFilterStatus === 'occupied') {
    filtered = filtered.filter(r => r.status === 'occupied');
  } else if (currentFilterStatus === 'maintenance') {
    filtered = filtered.filter(r => r.status === 'maintenance');
  }

  if (searchQueryRooms) {
    filtered = filtered.filter(r => {
      const matchRoom = r.number.toLowerCase().includes(searchQueryRooms);
      const matchBlock = r.block.toLowerCase().includes(searchQueryRooms);
      const matchType = (r.type || '').toLowerCase().includes(searchQueryRooms);
      const matchOcc = r.occupants && r.occupants.some(stu => 
        (stu.name && stu.name.toLowerCase().includes(searchQueryRooms)) ||
        (stu.rollNo && stu.rollNo.toLowerCase().includes(searchQueryRooms)) ||
        (stu.bedNumber && stu.bedNumber.toLowerCase().includes(searchQueryRooms))
      );
      return matchRoom || matchBlock || matchType || matchOcc;
    });
  }

  // Update dynamic count numbers on block and status tabs
  const countAll = document.getElementById('count-all');
  const countAvail = document.getElementById('count-available');
  const countOcc = document.getElementById('count-occupied');
  const countMaint = document.getElementById('count-maintenance');
  if (countAll) countAll.textContent = filtered.length;
  if (countAvail) countAvail.textContent = filtered.filter(r => r.availableBeds > 0 && r.status !== 'maintenance').length;
  if (countOcc) countOcc.textContent = filtered.filter(r => r.status === 'occupied').length;
  if (countMaint) countMaint.textContent = filtered.filter(r => r.status === 'maintenance').length;

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full py-12 text-center bg-white rounded-xl border border-slate-200">
        <i class="fa-solid fa-hotel text-3xl text-slate-300 mb-2"></i>
        <p class="text-sm font-semibold text-slate-600">No rooms found matching the selected block/search criteria</p>
      </div>
    `;
    return;
  }

  filtered.forEach(room => {
    const card = document.createElement('div');
    card.className = `room-card bg-white rounded-2xl border p-4 shadow-sm flex flex-col justify-between ${
      room.status === 'maintenance' 
        ? 'border-amber-300 bg-amber-50/20' 
        : (room.isFull ? 'border-slate-200' : 'border-emerald-200')
    }`;

    let statusBadge = '';
    if (room.status === 'maintenance') {
      statusBadge = `<span class="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1"><i class="fa-solid fa-wrench"></i> Offline</span>`;
    } else if (room.isFull) {
      statusBadge = `<span class="bg-slate-100 text-slate-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full">Full (${room.currentOccupantsCount}/${room.capacity})</span>`;
    } else {
      statusBadge = `<span class="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1"><i class="fa-solid fa-check"></i> ${room.availableBeds} Free</span>`;
    }

    let occupantsHTML = '';
    if (room.occupants && room.occupants.length > 0) {
      occupantsHTML = room.occupants.map(stu => `
        <div class="flex items-center justify-between bg-slate-50 p-1.5 rounded-lg text-xs">
          <div class="flex items-center gap-2">
            <img src="${stu.avatar}" class="w-6 h-6 rounded-full object-cover">
            <div>
              <p class="font-bold text-slate-800 leading-none">${stu.name}</p>
              <p class="text-[10px] text-slate-400">${stu.rollNo} • ${stu.bedNumber || 'Bed'}</p>
            </div>
          </div>
          <button onclick="deallocateStudent('${stu.id}', '${stu.name}')" title="Checkout Student" class="text-rose-500 hover:text-rose-700 p-1">
            <i class="fa-solid fa-arrow-right-from-bracket"></i>
          </button>
        </div>
      `).join('');
    } else if (room.status === 'maintenance') {
      occupantsHTML = `
        <div class="bg-amber-100/60 p-2.5 rounded-lg text-xs text-amber-900">
          <p class="font-bold flex items-center gap-1"><i class="fa-solid fa-triangle-exclamation"></i> Work in Progress:</p>
          <p class="text-[11px] mt-0.5">${room.maintenanceReason || 'Scheduled Repair'}</p>
        </div>
      `;
    } else {
      occupantsHTML = `
        <div class="text-center py-2.5 bg-slate-50 rounded-lg text-xs text-slate-400">
          <i class="fa-solid fa-bed text-slate-300"></i> Vacant Room (${room.capacity} beds)
        </div>
      `;
    }

    let actionButtons = '';
    if (room.status === 'maintenance') {
      actionButtons = `
        <button onclick="promptReleaseMaintenance('${room.id}', '${room.number}')" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-xl transition shadow flex items-center justify-center gap-1.5">
          <i class="fa-solid fa-circle-check"></i> Complete Repair & Open
        </button>
      `;
    } else {
      const canAllocate = room.availableBeds > 0;
      actionButtons = `
        <div class="grid grid-cols-2 gap-2">
          <button onclick="openAllocationModalForRoom('${room.id}')" ${!canAllocate ? 'disabled' : ''} class="${canAllocate ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'bg-slate-100 text-slate-400 cursor-not-allowed'} text-xs font-bold py-2 rounded-xl transition flex items-center justify-center gap-1">
            <i class="fa-solid fa-user-plus"></i> Allocate
          </button>
          <button onclick="promptPutMaintenance('${room.id}', '${room.number}')" class="bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-800 text-xs font-semibold py-2 rounded-xl transition flex items-center justify-center gap-1 border border-slate-200">
            <i class="fa-solid fa-wrench"></i> Repair
          </button>
        </div>
      `;
    }

    card.innerHTML = `
      <div>
        <div class="flex items-start justify-between">
          <div>
            <div class="flex items-center gap-1.5">
              <span class="text-base font-black text-slate-900">Room ${room.number}</span>
              ${room.hasAC ? '<span class="bg-blue-50 text-blue-700 text-[10px] font-bold px-1 rounded">AC</span>' : ''}
              <span class="text-[10px] text-slate-400">(${room.type})</span>
            </div>
            <p class="text-[11px] text-slate-500 font-medium">${room.block} • Floor ${room.floor}</p>
          </div>
          <div>${statusBadge}</div>
        </div>

        <div class="mt-2.5">
          <div class="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
            <span>Members: ${room.currentOccupantsCount}/${room.capacity}</span>
            <span>₹${room.pricePerMonth.toLocaleString()}/mo</span>
          </div>
          <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div class="${room.status === 'maintenance' ? 'bg-amber-500' : (room.isFull ? 'bg-indigo-600' : 'bg-emerald-500')} h-1.5 rounded-full" style="width: ${Math.round((room.currentOccupantsCount / room.capacity) * 100)}%"></div>
          </div>
        </div>

        <div class="mt-2.5 space-y-1.5">
          ${occupantsHTML}
        </div>
      </div>

      <div class="mt-3 pt-2.5 border-t border-slate-100">
        ${actionButtons}
      </div>
    `;

    grid.appendChild(card);
  });
}

// Render Mess Menu
function renderMessMenu() {
  const grid = document.getElementById('mess-grid');
  if (!grid) return;
  grid.innerHTML = '';

  cachedMess.forEach(item => {
    const card = document.createElement('div');
    card.className = 'bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3';
    card.innerHTML = `
      <div class="flex items-center justify-between border-b pb-2">
        <h4 class="font-bold text-sm text-indigo-900 flex items-center gap-2">
          <i class="fa-solid fa-calendar-day text-indigo-500"></i> ${item.day}
        </h4>
        <span class="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-bold">4 Meals</span>
      </div>
      <div class="space-y-2 text-xs">
        <div>
          <span class="font-bold text-amber-800 block text-[11px] uppercase">Breakfast (7:30 - 9:00 AM):</span>
          <p class="text-slate-600">${item.breakfast}</p>
        </div>
        <div>
          <span class="font-bold text-emerald-800 block text-[11px] uppercase">Lunch (12:30 - 2:00 PM):</span>
          <p class="text-slate-600">${item.lunch}</p>
        </div>
        <div>
          <span class="font-bold text-purple-800 block text-[11px] uppercase">Snacks & Tea (4:30 - 5:30 PM):</span>
          <p class="text-slate-600">${item.snacks}</p>
        </div>
        <div>
          <span class="font-bold text-blue-800 block text-[11px] uppercase">Dinner (7:30 - 9:30 PM):</span>
          <p class="text-slate-600">${item.dinner}</p>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Gate pass search handler & renderer
function handleGatePassSearch(val) {
  searchQueryGatePass = (val || '').trim().toLowerCase();
  renderGatePassTable();
}

function renderGatePassTable() {
  const tbody = document.getElementById('gatepass-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  let passes = cachedGatePasses;
  if (searchQueryGatePass) {
    passes = passes.filter(gp => 
      gp.id.toLowerCase().includes(searchQueryGatePass) ||
      gp.studentName.toLowerCase().includes(searchQueryGatePass) ||
      gp.rollNo.toLowerCase().includes(searchQueryGatePass) ||
      (gp.roomNumber && String(gp.roomNumber).toLowerCase().includes(searchQueryGatePass)) ||
      (gp.destination && gp.destination.toLowerCase().includes(searchQueryGatePass)) ||
      (gp.reason && gp.reason.toLowerCase().includes(searchQueryGatePass)) ||
      (gp.status && gp.status.toLowerCase().includes(searchQueryGatePass))
    );
  }

  if (passes.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-8 text-slate-400">
          <i class="fa-solid fa-id-card text-2xl text-slate-300 mb-1 block"></i>
          No gate pass requests found matching "${searchQueryGatePass}".
        </td>
      </tr>
    `;
    return;
  }

  passes.forEach(gp => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition';

    let statusBadge = gp.status === 'Approved'
      ? '<span class="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded">Approved</span>'
      : (gp.status === 'Rejected' 
          ? '<span class="bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded">Rejected</span>'
          : '<span class="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded">Pending</span>');

    let actions = gp.status === 'Pending' ? `
      <div class="flex items-center justify-end gap-1.5">
        <button onclick="updateGatePassStatus('${gp.id}', 'Approved')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-2.5 py-1 rounded shadow">Approve</button>
        <button onclick="updateGatePassStatus('${gp.id}', 'Rejected')" class="bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold px-2.5 py-1 rounded shadow">Reject</button>
      </div>
    ` : `<span class="text-[11px] text-slate-400">${gp.wardenRemarks || 'Actioned'}</span>`;

    tr.innerHTML = `
      <td class="px-4 py-3 font-mono font-bold text-slate-700">${gp.id}</td>
      <td class="px-4 py-3 font-semibold text-slate-800">${gp.studentName} <span class="text-[10px] text-slate-400 block">${gp.rollNo}</span></td>
      <td class="px-4 py-3 font-bold text-indigo-700">Room ${gp.roomNumber}</td>
      <td class="px-4 py-3">
        <p class="font-bold text-slate-800">${gp.destination}</p>
        <p class="text-[10px] text-slate-500">${gp.reason}</p>
      </td>
      <td class="px-4 py-3 text-[11px] text-slate-600">
        <div><i class="fa-solid fa-arrow-right-from-bracket text-rose-400 mr-1"></i> ${gp.departureDate}</div>
        <div><i class="fa-solid fa-arrow-right-to-bracket text-emerald-400 mr-1"></i> ${gp.returnDate}</div>
      </td>
      <td class="px-4 py-3">${statusBadge}</td>
      <td class="px-4 py-3 text-right">${actions}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Warden update gate pass
async function updateGatePassStatus(passId, status) {
  try {
    const res = await fetch(`/api/gatepass/${passId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, remarks: `Reviewed & marked as ${status}` })
    }).then(r => r.json());

    if (res.success) {
      showToast(`Gate pass ${passId} marked as ${status}!`, 'success');
      fetchFreshData();
    }
  } catch (err) {
    showToast('Failed to update gate pass', 'error');
  }
}

// Render Attendance Grid
function renderAttendanceGrid() {
  const grid = document.getElementById('attendance-grid');
  if (!grid) return;
  grid.innerHTML = '';

  cachedAttendance.forEach(att => {
    const card = document.createElement('div');
    card.className = 'bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4';
    card.innerHTML = `
      <div class="flex items-center justify-between border-b pb-3">
        <h4 class="font-bold text-sm text-slate-900">${att.block}</h4>
        <span class="text-xs bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded">${att.date}</span>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
          <span class="text-xl font-black text-emerald-600 block">${att.present}</span>
          <span class="text-[10px] font-bold text-emerald-800 uppercase">Present</span>
        </div>
        <div class="bg-blue-50 p-3 rounded-xl border border-blue-100">
          <span class="text-xl font-black text-blue-600 block">${att.onLeave}</span>
          <span class="text-[10px] font-bold text-blue-800 uppercase">On Leave</span>
        </div>
        <div class="bg-rose-50 p-3 rounded-xl border border-rose-100">
          <span class="text-xl font-black text-rose-600 block">${att.absent}</span>
          <span class="text-[10px] font-bold text-rose-800 uppercase">Absent</span>
        </div>
      </div>
      <div class="flex justify-between items-center text-[11px] text-slate-500 pt-2 border-t">
        <span>Verified by: ${att.checkedBy}</span>
        <span class="text-emerald-600 font-bold"><i class="fa-solid fa-circle-check"></i> Headcount Ok</span>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Visitor search handler & renderer
function handleVisitorSearch(val) {
  searchQueryVisitors = (val || '').trim().toLowerCase();
  renderVisitorsTable();
}

function renderVisitorsTable() {
  const tbody = document.getElementById('visitors-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  let visitors = cachedVisitors;
  if (searchQueryVisitors) {
    visitors = visitors.filter(v => 
      v.visitorName.toLowerCase().includes(searchQueryVisitors) ||
      v.phone.toLowerCase().includes(searchQueryVisitors) ||
      (v.studentName && v.studentName.toLowerCase().includes(searchQueryVisitors)) ||
      (v.roomNumber && String(v.roomNumber).toLowerCase().includes(searchQueryVisitors)) ||
      (v.relation && v.relation.toLowerCase().includes(searchQueryVisitors)) ||
      (v.purpose && v.purpose.toLowerCase().includes(searchQueryVisitors))
    );
  }

  if (visitors.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-8 text-slate-400">
          <i class="fa-solid fa-person-walking-arrow-right text-2xl text-slate-300 mb-1 block"></i>
          No visitor entries found matching "${searchQueryVisitors}".
        </td>
      </tr>
    `;
    return;
  }

  visitors.forEach(v => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition';
    tr.innerHTML = `
      <td class="px-4 py-3 font-bold text-slate-800">${v.visitorName}</td>
      <td class="px-4 py-3 font-mono">${v.phone}</td>
      <td class="px-4 py-3 text-slate-600">${v.relation}</td>
      <td class="px-4 py-3 font-semibold text-indigo-700">${v.studentName}</td>
      <td class="px-4 py-3 font-bold">Room ${v.roomNumber}</td>
      <td class="px-4 py-3 text-[11px] text-slate-500">${v.checkIn} - ${v.checkOut}</td>
      <td class="px-4 py-3 text-slate-600">${v.purpose}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Visitor modal helpers
function openVisitorModal() {
  document.getElementById('modal-visitor').classList.remove('hidden');
}

function closeVisitorModal() {
  document.getElementById('modal-visitor').classList.add('hidden');
}

async function handleVisitorSubmit(e) {
  e.preventDefault();
  const visitorName = document.getElementById('vis-name').value;
  const phone = document.getElementById('vis-phone').value;
  const relation = document.getElementById('vis-relation').value;
  const studentName = document.getElementById('vis-student').value;
  const roomNumber = document.getElementById('vis-room').value;
  const purpose = document.getElementById('vis-purpose').value;

  try {
    const res = await fetch('/api/visitors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorName, phone, relation, studentName, roomNumber, purpose })
    }).then(r => r.json());

    if (res.success) {
      showToast('Visitor entry logged successfully!', 'success');
      closeVisitorModal();
      document.getElementById('form-visitor').reset();
      fetchFreshData();
    }
  } catch (err) {
    showToast('Failed to log visitor', 'error');
  }
}

// Student Gate Pass Submit
async function handleStudentGatePassSubmit(e) {
  e.preventDefault();
  const destination = document.getElementById('gp-dest').value;
  const departureDate = document.getElementById('gp-dep').value;
  const returnDate = document.getElementById('gp-ret').value;
  const reason = document.getElementById('gp-reason').value;

  try {
    const res = await fetch('/api/gatepass', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: currentStudentId,
        destination,
        departureDate,
        returnDate,
        reason
      })
    }).then(r => r.json());

    if (res.success) {
      showToast('Digital Gate Pass application submitted to warden!', 'success');
      document.getElementById('student-gatepass-form').reset();
      fetchFreshData();
    }
  } catch (err) {
    showToast('Failed to apply gate pass', 'error');
  }
}

// Student Directory search handler & renderer
function handleStudentSearch(val) {
  searchQueryStudents = (val || '').trim().toLowerCase();
  renderStudentsTable();
}

function renderStudentsTable() {
  const tbody = document.getElementById('students-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  let students = cachedStudents;
  if (searchQueryStudents) {
    students = students.filter(stu => 
      stu.name.toLowerCase().includes(searchQueryStudents) ||
      stu.rollNo.toLowerCase().includes(searchQueryStudents) ||
      (stu.email && stu.email.toLowerCase().includes(searchQueryStudents)) ||
      (stu.roomNumber && String(stu.roomNumber).toLowerCase().includes(searchQueryStudents)) ||
      (stu.department && stu.department.toLowerCase().includes(searchQueryStudents)) ||
      (stu.guardianName && stu.guardianName.toLowerCase().includes(searchQueryStudents)) ||
      (stu.gender && stu.gender.toLowerCase().includes(searchQueryStudents))
    );
  }

  if (students.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-8 text-slate-400">
          <i class="fa-solid fa-user-slash text-2xl text-slate-300 mb-1 block"></i>
          No students found matching "${searchQueryStudents}".
        </td>
      </tr>
    `;
    return;
  }

  students.forEach(stu => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition';

    let roomBadge = stu.roomId 
      ? `<span class="bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded">Room ${stu.roomNumber} (${stu.bedNumber || 'Bed'})</span>`
      : `<span class="bg-purple-100 text-purple-700 font-bold px-2 py-0.5 rounded">Pending Allocation</span>`;

    let feeBadge = stu.feeStatus === 'Paid' 
      ? '<span class="text-emerald-600 font-bold">Paid</span>' 
      : `<span class="text-rose-600 font-bold">Due ₹${stu.pendingFee}</span>`;

    let actionBtn = stu.roomId 
      ? `<button onclick="deallocateStudent('${stu.id}', '${stu.name}')" class="text-xs text-rose-600 hover:text-rose-800 font-semibold">Deallocate</button>`
      : `<button onclick="openAllocationModalForStudent('${stu.id}')" class="text-xs bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 rounded font-semibold shadow">Allocate</button>`;

    tr.innerHTML = `
      <td class="px-4 py-3 font-semibold text-slate-800 flex items-center gap-2">
        <img src="${stu.avatar}" class="w-7 h-7 rounded-full object-cover">
        <div>
          <p class="leading-none">${stu.name}</p>
          <p class="text-[10px] text-slate-400 font-normal">${stu.email}</p>
        </div>
      </td>
      <td class="px-4 py-3 font-mono font-medium">${stu.rollNo}</td>
      <td class="px-4 py-3">${stu.department} (${stu.year})</td>
      <td class="px-4 py-3">${roomBadge}</td>
      <td class="px-4 py-3">${feeBadge}</td>
      <td class="px-4 py-3 text-slate-500">${stu.guardianName} (${stu.guardianPhone || 'N/A'})</td>
      <td class="px-4 py-3 text-right">${actionBtn}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Maintenance Tickets search handler & renderer
function handleMaintenanceSearch(val) {
  searchQueryMaintenance = (val || '').trim().toLowerCase();
  renderMaintenanceTable();
}

function renderMaintenanceTable() {
  const tbody = document.getElementById('maintenance-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  let tickets = cachedTickets;
  if (searchQueryMaintenance) {
    tickets = tickets.filter(tkt => 
      tkt.id.toLowerCase().includes(searchQueryMaintenance) ||
      (tkt.roomNumber && String(tkt.roomNumber).toLowerCase().includes(searchQueryMaintenance)) ||
      (tkt.studentName && tkt.studentName.toLowerCase().includes(searchQueryMaintenance)) ||
      (tkt.title && tkt.title.toLowerCase().includes(searchQueryMaintenance)) ||
      (tkt.description && tkt.description.toLowerCase().includes(searchQueryMaintenance)) ||
      (tkt.category && tkt.category.toLowerCase().includes(searchQueryMaintenance)) ||
      (tkt.assignedStaff && tkt.assignedStaff.toLowerCase().includes(searchQueryMaintenance)) ||
      (tkt.status && tkt.status.toLowerCase().includes(searchQueryMaintenance))
    );
  }

  if (tickets.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center py-8 text-slate-400">
          <i class="fa-solid fa-wrench text-2xl text-slate-300 mb-1 block"></i>
          No maintenance tickets found matching "${searchQueryMaintenance}".
        </td>
      </tr>
    `;
    return;
  }

  tickets.forEach(tkt => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition';

    let priorityBadge = tkt.priority === 'Urgent' 
      ? '<span class="bg-rose-100 text-rose-700 font-bold px-2 py-0.5 rounded text-[10px]">Urgent</span>'
      : (tkt.priority === 'Medium' ? '<span class="bg-amber-100 text-amber-700 font-bold px-2 py-0.5 rounded text-[10px]">Medium</span>' : '<span class="bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded text-[10px]">Low</span>');

    let statusBadge = tkt.status === 'Resolved'
      ? '<span class="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded text-[10px]">Resolved</span>'
      : (tkt.status === 'In Progress' ? '<span class="bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded text-[10px]">In Progress</span>' : '<span class="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded text-[10px]">Pending</span>');

    let actionBtn = tkt.status !== 'Resolved'
      ? `<button onclick="markTicketResolved('${tkt.id}')" class="text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 rounded font-semibold">Resolve</button>`
      : `<span class="text-[11px] text-slate-400">Fixed</span>`;

    tr.innerHTML = `
      <td class="px-4 py-3 font-mono font-bold text-slate-700">${tkt.id}</td>
      <td class="px-4 py-3 font-semibold text-indigo-700">Room ${tkt.roomNumber || 'General'}</td>
      <td class="px-4 py-3 text-slate-700">${tkt.studentName || 'Staff'}</td>
      <td class="px-4 py-3">
        <p class="font-bold text-slate-800">${tkt.title}</p>
        <p class="text-[10px] text-slate-500">${tkt.description || tkt.category}</p>
      </td>
      <td class="px-4 py-3">${priorityBadge}</td>
      <td class="px-4 py-3 text-slate-600">${tkt.assignedStaff || 'Unassigned'}</td>
      <td class="px-4 py-3">${statusBadge}</td>
      <td class="px-4 py-3 text-right">${actionBtn}</td>
    `;
    tbody.appendChild(tr);
  });
}

// Student Selector
function populateStudentSelector() {
  const select = document.getElementById('student-profile-select');
  if (!select) return;
  select.innerHTML = '';

  cachedStudents.forEach(stu => {
    const opt = document.createElement('option');
    opt.value = stu.id;
    opt.textContent = `${stu.name} (${stu.rollNo}) - ${stu.roomId ? 'Allocated' : 'Waiting'}`;
    if (stu.id === currentStudentId) opt.selected = true;
    select.appendChild(opt);
  });
}

// Load Specific Student Profile
async function loadStudentProfile(studentId) {
  currentStudentId = studentId;
  try {
    const res = await fetch(`/api/student/${studentId}/portal`).then(r => r.json());
    const { student, room, roommates, tickets, gatePasses } = res;

    document.getElementById('stu-avatar').src = student.avatar;
    document.getElementById('stu-name').textContent = student.name;
    document.getElementById('stu-rollno').textContent = student.rollNo;
    document.getElementById('stu-dept').textContent = `${student.department} • ${student.year}`;
    document.getElementById('stu-email').textContent = student.email;
    document.getElementById('stu-phone').textContent = student.phone || 'N/A';
    document.getElementById('stu-guardian').textContent = `${student.guardianName} (${student.guardianPhone || 'N/A'})`;

    document.getElementById('stu-feebadge').textContent = student.feeStatus;
    document.getElementById('stu-feebadge').className = student.feeStatus === 'Paid' 
      ? 'text-xs px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-700'
      : 'text-xs px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-700';
    document.getElementById('stu-feeamount').textContent = `₹${student.feeAmount || 6500}`;
    document.getElementById('stu-pendingfee').textContent = `₹${student.pendingFee || 0}`;

    const roomContent = document.getElementById('stu-room-content');
    const noRoomContent = document.getElementById('stu-no-room-content');

    if (room) {
      roomContent.classList.remove('hidden');
      noRoomContent.classList.add('hidden');
      document.getElementById('stu-room-number').textContent = `Room ${room.number}`;
      document.getElementById('stu-room-block').textContent = `${room.block} • Floor ${room.floor}`;
      document.getElementById('stu-room-bed').textContent = student.bedNumber || 'Bed-A';
      document.getElementById('stu-room-type').textContent = `${room.type} (${room.hasAC ? 'AC Room' : 'Non-AC'})`;

      const amContainer = document.getElementById('stu-amenities');
      amContainer.innerHTML = (room.amenities || ['Attached Washroom', 'Wi-Fi', 'Wardrobe']).map(am => `
        <span class="bg-slate-100 text-slate-700 text-[10px] font-semibold px-2 py-1 rounded-md flex items-center gap-1">
          <i class="fa-solid fa-circle-check text-emerald-500"></i> ${am}
        </span>
      `).join('');
    } else {
      roomContent.classList.add('hidden');
      noRoomContent.classList.remove('hidden');
    }

    const rmContainer = document.getElementById('stu-roommates-list');
    document.getElementById('stu-roommates-count').textContent = roommates.length;
    rmContainer.innerHTML = '';

    if (roommates.length === 0) {
      rmContainer.innerHTML = `
        <div class="text-center py-6 text-slate-400 text-xs">
          <i class="fa-solid fa-users text-2xl text-slate-300 mb-1"></i>
          <p>No roommates assigned in this room yet.</p>
        </div>
      `;
    } else {
      roommates.forEach(rm => {
        rmContainer.innerHTML += `
          <div class="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100">
            <div class="flex items-center gap-3">
              <img src="${rm.avatar}" class="w-9 h-9 rounded-full object-cover border border-slate-200">
              <div>
                <h4 class="font-bold text-slate-800 text-xs">${rm.name}</h4>
                <p class="text-[10px] text-indigo-600 font-semibold">${rm.rollNo} • ${rm.bedNumber || 'Bed'}</p>
                <p class="text-[10px] text-slate-400">${rm.department} (${rm.year})</p>
              </div>
            </div>
            <a href="tel:${rm.phone}" class="text-slate-400 hover:text-indigo-600 p-2">
              <i class="fa-solid fa-phone"></i>
            </a>
          </div>
        `;
      });
    }

    // Student gate passes
    const gpContainer = document.getElementById('stu-gatepasses-list');
    gpContainer.innerHTML = '';
    if (gatePasses && gatePasses.length > 0) {
      gatePasses.forEach(gp => {
        gpContainer.innerHTML += `
          <div class="p-2.5 bg-slate-50 rounded-lg text-xs flex justify-between items-center">
            <div>
              <span class="font-bold">${gp.destination}</span>
              <span class="text-[10px] text-slate-400 block">${gp.departureDate}</span>
            </div>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded ${gp.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' : (gp.status === 'Rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800')}">${gp.status}</span>
          </div>
        `;
      });
    }

    // Student tickets
    const tktContainer = document.getElementById('stu-tickets-list');
    tktContainer.innerHTML = '';
    if (tickets.length === 0) {
      tktContainer.innerHTML = `
        <div class="text-center py-6 text-slate-400 text-xs">
          <i class="fa-solid fa-circle-check text-2xl text-emerald-400 mb-1"></i>
          <p>No complaints filed for your room.</p>
        </div>
      `;
    } else {
      tickets.forEach(tkt => {
        tktContainer.innerHTML += `
          <div class="p-2.5 bg-slate-50 rounded-lg text-xs flex justify-between items-center">
            <div>
              <span class="font-bold">${tkt.title}</span>
              <span class="text-[10px] text-slate-400 block">${tkt.createdAt}</span>
            </div>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded ${tkt.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${tkt.status}</span>
          </div>
        `;
      });
    }

  } catch (err) {
    console.error('Error loading student profile:', err);
  }
}

// Student Ticket Form
async function handleStudentTicketSubmit(e) {
  e.preventDefault();
  const category = document.getElementById('ticket-category').value;
  const title = document.getElementById('ticket-title').value;
  const description = document.getElementById('ticket-desc').value;
  const priority = document.getElementById('ticket-priority').value;

  try {
    const res = await fetch('/api/maintenance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: currentStudentId, category, title, description, priority })
    }).then(r => r.json());

    if (res.success) {
      showToast('Maintenance complaint registered successfully!', 'success');
      document.getElementById('student-ticket-form').reset();
      fetchFreshData();
    }
  } catch (err) {
    showToast('Failed to submit ticket', 'error');
  }
}

// Online Student Registration
async function handleRegistration(e) {
  e.preventDefault();
  const name = document.getElementById('reg-name').value;
  const rollNo = document.getElementById('reg-rollno').value;
  const email = document.getElementById('reg-email').value;
  const phone = document.getElementById('reg-phone').value;
  const gender = document.getElementById('reg-gender').value;
  const department = document.getElementById('reg-dept').value;
  const year = document.getElementById('reg-year').value;
  const guardianName = document.getElementById('reg-guardian').value;
  const guardianPhone = document.getElementById('reg-guardianphone').value;

  try {
    const res = await fetch('/api/students/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, rollNo, email, phone, gender, department, year, guardianName, guardianPhone })
    }).then(r => r.json());

    if (res.success) {
      showToast('Online registration submitted! Added to allocation queue.', 'success');
      closeRegisterModal();
      document.getElementById('form-register').reset();
      fetchFreshData();
    } else {
      showToast(res.error || 'Registration failed', 'error');
    }
  } catch (err) {
    showToast('Network error during registration', 'error');
  }
}

// Allocation Helpers
function openAllocationModalForWaiting() {
  openAllocationModal();
}
function openAllocationModalForStudent(studentId) {
  openAllocationModal(studentId, null);
}
function openAllocationModalForRoom(roomId) {
  openAllocationModal(null, roomId);
}

function openAllocationModal(preferredStudentId = null, preferredRoomId = null) {
  const modal = document.getElementById('modal-allocate');
  const stuSelect = document.getElementById('alloc-student');
  const roomSelect = document.getElementById('alloc-room');

  stuSelect.innerHTML = '';
  roomSelect.innerHTML = '';

  const unallocated = cachedStudents.filter(s => !s.roomId);
  const studentsToShow = unallocated.length > 0 ? unallocated : cachedStudents;

  studentsToShow.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = `${s.name} (${s.rollNo}) - ${s.gender} - ${s.department}`;
    if (preferredStudentId && s.id === preferredStudentId) opt.selected = true;
    stuSelect.appendChild(opt);
  });

  const availableRooms = cachedRooms.filter(r => r.status !== 'maintenance' && r.availableBeds > 0);

  if (availableRooms.length === 0) {
    showToast('No rooms currently have available beds!', 'error');
    return;
  }

  availableRooms.forEach(r => {
    const opt = document.createElement('option');
    opt.value = r.id;
    opt.textContent = `Room ${r.number} (${r.block}, F${r.floor}) - ${r.availableBeds}/${r.capacity} Beds Free [₹${r.pricePerMonth}/mo]`;
    if (preferredRoomId && r.id === preferredRoomId) opt.selected = true;
    roomSelect.appendChild(opt);
  });

  updateBedDropdown(roomSelect.value);
  modal.classList.remove('hidden');
}

function updateBedDropdown(roomId) {
  const room = cachedRooms.find(r => r.id === roomId);
  const preview = document.getElementById('alloc-room-preview');
  if (room) {
    preview.innerHTML = `
      <div class="flex justify-between items-center">
        <span class="font-bold">Room ${room.number} (${room.type})</span>
        <span class="text-xs bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded font-bold">${room.availableBeds} bed(s) available</span>
      </div>
      <p class="text-[11px] text-indigo-700 mt-1">Block: ${room.block} • Rent: ₹${room.pricePerMonth}/month</p>
    `;
  }
}

function closeAllocateModal() {
  document.getElementById('modal-allocate').classList.add('hidden');
}

async function handleAllocationSubmit(e) {
  e.preventDefault();
  const studentId = document.getElementById('alloc-student').value;
  const roomId = document.getElementById('alloc-room').value;
  const bedNumber = document.getElementById('alloc-bed').value;

  try {
    const res = await fetch('/api/allocations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, roomId, bedNumber })
    }).then(r => r.json());

    if (res.success) {
      showToast(res.message, 'success');
      closeAllocateModal();
      fetchFreshData();
    } else {
      showToast(res.error || 'Allocation failed', 'error');
    }
  } catch (err) {
    showToast('Failed to allocate student', 'error');
  }
}

// Deallocate Student
async function deallocateStudent(studentId, name) {
  if (!confirm(`Are you sure you want to checkout student ${name}?`)) return;

  try {
    const res = await fetch(`/api/allocations/${studentId}`, { method: 'DELETE' }).then(r => r.json());
    if (res.success) {
      showToast(res.message, 'success');
      fetchFreshData();
    }
  } catch (err) {
    showToast('Failed to deallocate student', 'error');
  }
}

// Toggle Maintenance
function promptPutMaintenance(roomId, roomNumber) {
  document.getElementById('maint-modal-title').textContent = `Put Room ${roomNumber} Under Maintenance`;
  document.getElementById('maint-room-id').value = roomId;
  document.getElementById('maint-action-type').value = 'start';
  document.getElementById('maint-reason-group').classList.remove('hidden');
  document.getElementById('maint-confirm-btn').textContent = 'Confirm Maintenance Lock';
  document.getElementById('modal-maintenance').classList.remove('hidden');
}

function promptPutMaintenanceGeneral() {
  const availableRooms = cachedRooms.filter(r => r.status !== 'maintenance');
  if (availableRooms.length > 0) {
    promptPutMaintenance(availableRooms[0].id, availableRooms[0].number);
  }
}

function promptReleaseMaintenance(roomId, roomNumber) {
  document.getElementById('maint-modal-title').textContent = `Release Room ${roomNumber} from Maintenance`;
  document.getElementById('maint-room-id').value = roomId;
  document.getElementById('maint-action-type').value = 'release';
  document.getElementById('maint-reason-group').classList.add('hidden');
  document.getElementById('maint-confirm-btn').textContent = 'Mark Ready for Occupancy';
  document.getElementById('modal-maintenance').classList.remove('hidden');
}

function closeMaintenanceModal() {
  document.getElementById('modal-maintenance').classList.add('hidden');
}

async function executeMaintenanceToggle() {
  const roomId = document.getElementById('maint-room-id').value;
  const action = document.getElementById('maint-action-type').value;
  const reason = document.getElementById('maint-reason').value;

  const isUnderMaintenance = action === 'start';

  try {
    const res = await fetch(`/api/rooms/${roomId}/maintenance`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isUnderMaintenance, reason })
    }).then(r => r.json());

    if (res.success) {
      showToast(isUnderMaintenance ? 'Room locked under maintenance!' : 'Room is now available for occupancy!', 'success');
      closeMaintenanceModal();
      fetchFreshData();
    }
  } catch (err) {
    showToast('Failed to update room maintenance status', 'error');
  }
}

// Add Room Modal & Logic
function openAddRoomModal() {
  document.getElementById('modal-add-room').classList.remove('hidden');
}

function closeAddRoomModal() {
  document.getElementById('modal-add-room').classList.add('hidden');
}

async function handleAddRoomSubmit(e) {
  e.preventDefault();
  const number = document.getElementById('newroom-number').value;
  const floor = document.getElementById('newroom-floor').value;
  const block = document.getElementById('newroom-block').value;
  const capacity = document.getElementById('newroom-capacity').value;
  const pricePerMonth = document.getElementById('newroom-price').value;
  const hasAC = document.getElementById('newroom-ac').checked;

  try {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ number, floor, block, capacity, pricePerMonth, hasAC })
    }).then(r => r.json());

    if (res.success) {
      showToast(`Room ${number} created successfully!`, 'success');
      closeAddRoomModal();
      document.getElementById('form-add-room').reset();
      fetchFreshData();
    } else {
      showToast(res.error || 'Failed to create room', 'error');
    }
  } catch (err) {
    showToast('Error creating room', 'error');
  }
}

// Mark Ticket Resolved
async function markTicketResolved(ticketId) {
  try {
    const res = await fetch(`/api/maintenance/${ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Resolved' })
    }).then(r => r.json());

    if (res.success) {
      showToast(`Ticket ${ticketId} marked resolved!`, 'success');
      fetchFreshData();
    }
  } catch (err) {
    showToast('Failed to update ticket', 'error');
  }
}

function simulatePayFee() {
  showToast('Payment Gateway Simulation: Dues cleared! Receipt sent to student email.', 'success');
}

function openRegisterModal() {
  document.getElementById('modal-register').classList.remove('hidden');
}

function closeRegisterModal() {
  document.getElementById('modal-register').classList.add('hidden');
}

async function resetDemoData() {
  if (!confirm('Reset all 62 rooms, allocations, and tickets to default demo state?')) return;
  try {
    await fetch('/api/reset-demo', { method: 'POST' });
    showToast('TeleDormitory database reset successfully!', 'success');
    fetchFreshData();
  } catch (err) {
    showToast('Failed to reset', 'error');
  }
}

// Owner Analytics, Residents Fee Register & Vacant Rooms
function updateOwnerAnalytics() {
  const { kpis, maintenanceRooms } = cachedOverview;
  if (!kpis) return;

  const revEl = document.getElementById('owner-total-revenue');
  const feeRateEl = document.getElementById('owner-fee-rate');
  if (revEl) revEl.textContent = `₹${(kpis.totalRevenueCollected || 0).toLocaleString()}`;
  
  const totalBilled = (kpis.totalRevenueCollected || 0) + (kpis.totalPendingFees || 0);
  const feeRate = totalBilled > 0 ? Math.round((kpis.totalRevenueCollected / totalBilled) * 100) : 100;
  if (feeRateEl) feeRateEl.textContent = `${feeRate}%`;

  // Boys Block A metrics
  if (kpis.boys) {
    const boysFilledEl = document.getElementById('owner-boys-filled');
    const boysVacantEl = document.getElementById('owner-boys-vacant');
    const boysEmptyEl = document.getElementById('owner-boys-empty');
    const boysMaintEl = document.getElementById('owner-boys-maint');
    if (boysFilledEl) boysFilledEl.textContent = `${kpis.boys.occupants}`;
    if (boysVacantEl) boysVacantEl.textContent = `${kpis.boys.vacantBeds}`;
    if (boysEmptyEl) boysEmptyEl.textContent = `${kpis.boys.emptyRooms}`;
    if (boysMaintEl) boysMaintEl.textContent = `${kpis.boys.maintenanceRooms}`;
  }

  // Girls Block B metrics
  if (kpis.girls) {
    const girlsFilledEl = document.getElementById('owner-girls-filled');
    const girlsVacantEl = document.getElementById('owner-girls-vacant');
    const girlsEmptyEl = document.getElementById('owner-girls-empty');
    const girlsMaintEl = document.getElementById('owner-girls-maint');
    if (girlsFilledEl) girlsFilledEl.textContent = `${kpis.girls.occupants}`;
    if (girlsVacantEl) girlsVacantEl.textContent = `${kpis.girls.vacantBeds}`;
    if (girlsEmptyEl) girlsEmptyEl.textContent = `${kpis.girls.emptyRooms}`;
    if (girlsMaintEl) girlsMaintEl.textContent = `${kpis.girls.maintenanceRooms}`;
  }

  // Executive Block C metrics
  if (kpis.executive) {
    const execFilledEl = document.getElementById('owner-exec-filled');
    const execVacantEl = document.getElementById('owner-exec-vacant');
    const execEmptyEl = document.getElementById('owner-exec-empty');
    const execMaintEl = document.getElementById('owner-exec-maint');
    if (execFilledEl) execFilledEl.textContent = `${kpis.executive.occupants}`;
    if (execVacantEl) execVacantEl.textContent = `${kpis.executive.vacantBeds}`;
    if (execEmptyEl) execEmptyEl.textContent = `${kpis.executive.emptyRooms}`;
    if (execMaintEl) execMaintEl.textContent = `${kpis.executive.maintenanceRooms}`;
  }

  // Campus-wide Empty rooms & Vacant beds
  const totalEmptyEl = document.getElementById('owner-total-empty');
  const totalVacantBedsEl = document.getElementById('owner-total-vacant-beds');
  if (totalEmptyEl) totalEmptyEl.textContent = `${kpis.vacantRoomsCount || 0} Rooms Empty`;
  if (totalVacantBedsEl) totalVacantBedsEl.textContent = `${kpis.vacantBeds || 0} Beds Free`;

  // Maintenance list
  const ownerMaintContainer = document.getElementById('owner-maintenance-list');
  const maintBadge = document.getElementById('owner-maint-badge');
  if (maintBadge) maintBadge.textContent = `${maintenanceRooms ? maintenanceRooms.length : 0} Offline`;
  if (ownerMaintContainer) {
    ownerMaintContainer.innerHTML = '';
    if (!maintenanceRooms || maintenanceRooms.length === 0) {
      ownerMaintContainer.innerHTML = `
        <div class="text-center py-6 text-emerald-600 text-xs font-semibold">
          <i class="fa-solid fa-circle-check text-2xl mb-1 block"></i>
          All rooms are operational! No rooms currently under maintenance.
        </div>
      `;
    } else {
      maintenanceRooms.forEach(r => {
        ownerMaintContainer.innerHTML += `
          <div class="flex items-center justify-between p-3 bg-amber-50/70 rounded-xl border border-amber-200">
            <div class="flex items-center gap-3">
              <div class="bg-amber-500 text-white p-2.5 rounded-lg">
                <i class="fa-solid fa-wrench"></i>
              </div>
              <div>
                <h4 class="font-bold text-amber-950 text-xs">Room ${r.number} (${r.block}, Floor ${r.floor})</h4>
                <p class="text-xs text-amber-800 font-medium">${r.reason}</p>
                <p class="text-[10px] text-amber-700">Capacity: ${r.capacity} beds currently offline</p>
              </div>
            </div>
            <button onclick="promptReleaseMaintenance('${r.id}', '${r.number}')" class="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow">
              Mark Fixed
            </button>
          </div>
        `;
      });
    }
  }

  // Populate Owner Roster & Vacant Rooms
  renderOwnerResidentsTable();
  renderOwnerVacantRooms();
}

// Master Resident Roster Search & Filter Handlers
function handleOwnerResidentSearch(val) {
  searchQueryOwnerResidents = (val || '').trim().toLowerCase();
  renderOwnerResidentsTable();
}

function filterOwnerResidents(filter) {
  ownerResidentFilter = filter;
  ['all', 'boys', 'girls', 'paid', 'due'].forEach(f => {
    const btn = document.getElementById(`own-res-${f}`);
    if (btn) {
      if (f === filter) {
        btn.classList.add('active', 'bg-white', 'shadow-sm', 'font-bold');
      } else {
        btn.classList.remove('active', 'bg-white', 'shadow-sm', 'font-bold');
      }
    }
  });
  renderOwnerResidentsTable();
}

function renderOwnerResidentsTable() {
  const tbody = document.getElementById('owner-residents-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  // Get all resident students who have an assigned room
  let residents = cachedStudents.filter(s => s.roomId !== null);

  // Apply tab filter
  if (ownerResidentFilter === 'boys') {
    residents = residents.filter(s => s.gender === 'Male' || (s.roomId && s.roomId.startsWith('A')));
  } else if (ownerResidentFilter === 'girls') {
    residents = residents.filter(s => s.gender === 'Female' || (s.roomId && s.roomId.startsWith('B')));
  } else if (ownerResidentFilter === 'paid') {
    residents = residents.filter(s => s.feeStatus === 'Paid');
  } else if (ownerResidentFilter === 'due') {
    residents = residents.filter(s => s.feeStatus !== 'Paid' || (s.pendingFee && s.pendingFee > 0));
  }

  // Apply search query
  if (searchQueryOwnerResidents) {
    residents = residents.filter(s => 
      s.name.toLowerCase().includes(searchQueryOwnerResidents) ||
      s.rollNo.toLowerCase().includes(searchQueryOwnerResidents) ||
      (s.roomNumber && String(s.roomNumber).toLowerCase().includes(searchQueryOwnerResidents)) ||
      (s.department && s.department.toLowerCase().includes(searchQueryOwnerResidents)) ||
      (s.guardianName && s.guardianName.toLowerCase().includes(searchQueryOwnerResidents))
    );
  }

  if (residents.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-8 text-slate-400">
          <i class="fa-solid fa-users-slash text-2xl text-slate-300 mb-1 block"></i>
          No resident students found matching the selected filter or search.
        </td>
      </tr>
    `;
    return;
  }

  residents.forEach(s => {
    const room = cachedRooms.find(r => r.id === s.roomId);
    const rent = room ? room.pricePerMonth : (s.feeAmount || 6500);
    const blockName = room ? room.block : (s.roomId.startsWith('A') ? 'Block A (Boys)' : (s.roomId.startsWith('B') ? 'Block B (Girls)' : 'Block C (Executive)'));

    const isBoy = s.gender === 'Male' || (s.roomId && s.roomId.startsWith('A'));
    const genderBadge = isBoy
      ? `<span class="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 w-fit"><i class="fa-solid fa-mars"></i> Boy</span>`
      : `<span class="bg-pink-50 text-pink-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 w-fit"><i class="fa-solid fa-venus"></i> Girl</span>`;

    const isPaid = (s.feeStatus === 'Paid' && (!s.pendingFee || s.pendingFee === 0));
    const feeBadge = isPaid
      ? `<span class="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 w-fit"><i class="fa-solid fa-circle-check"></i> Paid Full</span>`
      : `<span class="bg-rose-100 text-rose-800 text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 w-fit"><i class="fa-solid fa-circle-exclamation"></i> Due ₹${(s.pendingFee || 6500).toLocaleString()}</span>`;

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition';
    tr.innerHTML = `
      <td class="px-4 py-3">
        <div class="flex items-center gap-2.5">
          <img src="${s.avatar}" class="w-8 h-8 rounded-full object-cover border border-slate-200">
          <div>
            <p class="font-bold text-slate-900 leading-tight">${s.name}</p>
            <p class="text-[10px] text-slate-400 font-mono">${s.rollNo} • ${s.email}</p>
          </div>
        </div>
      </td>
      <td class="px-4 py-3">${genderBadge}</td>
      <td class="px-4 py-3 font-medium text-slate-700">${s.department} <span class="text-[10px] text-slate-400 block">${s.year}</span></td>
      <td class="px-4 py-3">
        <span class="font-bold text-indigo-800">Room ${s.roomNumber || 'Assigned'}</span>
        <span class="text-xs bg-indigo-50 text-indigo-700 font-bold px-1.5 py-0.5 rounded ml-1">${s.bedNumber || 'Bed'}</span>
        <span class="text-[10px] text-slate-400 block mt-0.5">${blockName}</span>
      </td>
      <td class="px-4 py-3 font-bold text-slate-800">₹${rent.toLocaleString()}/mo</td>
      <td class="px-4 py-3">${feeBadge}</td>
      <td class="px-4 py-3 text-slate-500 text-[11px]">
        <p class="font-semibold text-slate-700">${s.guardianName || 'Parent'}</p>
        <p class="text-[10px] text-slate-400">${s.guardianPhone || s.phone || 'N/A'}</p>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Completely Vacant Rooms Directory Filter & Renderer
function filterOwnerVacantRooms(block) {
  ownerVacantBlockFilter = block;
  ['all', 'Block A', 'Block B', 'Block C'].forEach(b => {
    const id = b === 'all' ? 'vtab-all' : (b === 'Block A' ? 'vtab-a' : (b === 'Block B' ? 'vtab-b' : 'vtab-c'));
    const btn = document.getElementById(id);
    if (btn) {
      if (b === block) {
        btn.classList.add('active', 'bg-white', 'shadow-sm', 'font-bold');
      } else {
        btn.classList.remove('active', 'bg-white', 'shadow-sm', 'font-bold');
      }
    }
  });
  renderOwnerVacantRooms();
}

function renderOwnerVacantRooms() {
  const grid = document.getElementById('owner-vacant-rooms-grid');
  const countEl = document.getElementById('owner-vacant-rooms-count');
  if (!grid) return;
  grid.innerHTML = '';

  // Filter rooms that are completely vacant (0 occupants and not in maintenance)
  const vacantRooms = cachedRooms.filter(r => r.status === 'vacant' || (r.currentOccupantsCount === 0 && r.status !== 'maintenance'));
  if (countEl) countEl.textContent = vacantRooms.length;

  let displayRooms = vacantRooms;
  if (ownerVacantBlockFilter !== 'all') {
    displayRooms = displayRooms.filter(r => r.block.toLowerCase().includes(ownerVacantBlockFilter.toLowerCase()));
  }

  if (displayRooms.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full py-8 text-center bg-slate-50 rounded-xl border border-slate-200">
        <i class="fa-solid fa-hotel text-2xl text-slate-300 mb-1 block"></i>
        <p class="text-xs font-semibold text-slate-600">No completely empty rooms in ${ownerVacantBlockFilter === 'all' ? 'the hostel' : ownerVacantBlockFilter}</p>
      </div>
    `;
    return;
  }

  displayRooms.forEach(room => {
    const card = document.createElement('div');
    card.className = 'p-3 bg-emerald-50/50 rounded-xl border border-emerald-200 hover:border-emerald-400 transition shadow-sm flex flex-col justify-between space-y-2';
    
    let blockBadge = '';
    if (room.block.includes('Block A')) {
      blockBadge = '<span class="text-[9px] bg-indigo-100 text-indigo-800 font-extrabold px-1.5 py-0.5 rounded">Block A (Boys)</span>';
    } else if (room.block.includes('Block B')) {
      blockBadge = '<span class="text-[9px] bg-pink-100 text-pink-800 font-extrabold px-1.5 py-0.5 rounded">Block B (Girls)</span>';
    } else {
      blockBadge = '<span class="text-[9px] bg-amber-100 text-amber-800 font-extrabold px-1.5 py-0.5 rounded">Block C (Exec)</span>';
    }

    card.innerHTML = `
      <div>
        <div class="flex items-center justify-between">
          <span class="text-sm font-black text-slate-900">Room ${room.number}</span>
          ${blockBadge}
        </div>
        <p class="text-[10px] text-slate-500 font-medium">Floor ${room.floor} • ${room.type}</p>
        <div class="mt-2 flex items-center justify-between text-xs font-bold">
          <span class="text-emerald-700 flex items-center gap-1">
            <i class="fa-solid fa-bed"></i> ${room.capacity} Beds Free
          </span>
          <span class="text-slate-800">₹${room.pricePerMonth}/m</span>
        </div>
      </div>
      <button onclick="openAllocationModalForRoom('${room.id}')" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold py-1.5 rounded-lg transition shadow flex items-center justify-center gap-1">
        <i class="fa-solid fa-user-plus"></i> Allocate
      </button>
    `;
    grid.appendChild(card);
  });
}

// Chart.js Visualizations for Owner
function renderOwnerCharts() {
  const { kpis } = cachedOverview;
  if (!kpis) return;

  const occCtx = document.getElementById('occupancyChart');
  if (occCtx) {
    if (occupancyChartInstance) occupancyChartInstance.destroy();
    occupancyChartInstance = new Chart(occCtx, {
      type: 'doughnut',
      data: {
        labels: ['Fully Occupied Rooms', 'Partially Occupied', 'Vacant Rooms', 'Under Maintenance'],
        datasets: [{
          data: [
            kpis.fullyOccupiedCount,
            kpis.partialCount,
            kpis.vacantRoomsCount,
            kpis.maintenanceCount
          ],
          backgroundColor: ['#4f46e5', '#3b82f6', '#10b981', '#f59e0b']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } }
      }
    });
  }

  const blockCtx = document.getElementById('blockChart');
  if (blockCtx) {
    if (blockChartInstance) blockChartInstance.destroy();

    const blockMap = {};
    cachedRooms.forEach(r => {
      const shortBlock = r.block.split('(')[0].trim();
      if (!blockMap[shortBlock]) {
        blockMap[shortBlock] = { total: 0, occupied: 0 };
      }
      blockMap[shortBlock].total += r.capacity;
      blockMap[shortBlock].occupied += r.currentOccupantsCount;
    });

    const labels = Object.keys(blockMap);
    const totalData = labels.map(l => blockMap[l].total);
    const occData = labels.map(l => blockMap[l].occupied);

    blockChartInstance = new Chart(blockCtx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Occupied Beds', data: occData, backgroundColor: '#4f46e5' },
          { label: 'Total Capacity', data: totalData, backgroundColor: '#e2e8f0' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }
}
