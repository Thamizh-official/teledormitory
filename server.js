const express = require('express');
const cors = require('cors');
const path = require('path');
const { getDB, saveDB, syncRoomStatuses, initialData } = require('./db');

const app = express();
const PORT = process.env.PORT || 7777;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 1. Overall System Analytics & KPIs
app.get('/api/overview', (req, res) => {
  const db = getDB();
  syncRoomStatuses(db);
  saveDB(db);

  const totalRooms = db.rooms.length;
  const totalBedCapacity = db.rooms.reduce((acc, r) => acc + r.capacity, 0);
  const allocatedStudents = db.students.filter(s => s.roomId !== null);
  const totalOccupants = allocatedStudents.length;
  const vacantBeds = Math.max(0, totalBedCapacity - totalOccupants);
  const occupancyRate = totalBedCapacity > 0 ? Math.round((totalOccupants / totalBedCapacity) * 100) : 0;

  const maintenanceRooms = db.rooms.filter(r => r.status === 'maintenance');
  const fullyOccupiedRooms = db.rooms.filter(r => r.status === 'occupied');
  const partiallyOccupiedRooms = db.rooms.filter(r => r.status === 'partial');
  const vacantRooms = db.rooms.filter(r => r.status === 'vacant');

  const pendingAllocations = db.students.filter(s => !s.roomId);

  const totalRevenueCollected = db.students.reduce((acc, s) => acc + (s.feeAmount || 0), 0);
  const totalPendingFees = db.students.reduce((acc, s) => acc + (s.pendingFee || 0), 0);

  const openTickets = db.maintenanceTickets.filter(t => t.status !== 'Resolved').length;

  const blockARooms = db.rooms.filter(r => r.block.includes('Block A'));
  const blockBRooms = db.rooms.filter(r => r.block.includes('Block B'));
  const blockCRooms = db.rooms.filter(r => r.block.includes('Block C'));

  const blockAOccupants = db.students.filter(s => s.roomId && s.roomId.startsWith('A')).length;
  const blockBOccupants = db.students.filter(s => s.roomId && s.roomId.startsWith('B')).length;
  const blockCOccupants = db.students.filter(s => s.roomId && s.roomId.startsWith('C')).length;

  const blockACapacity = blockARooms.reduce((acc, r) => acc + r.capacity, 0);
  const blockBCapacity = blockBRooms.reduce((acc, r) => acc + r.capacity, 0);
  const blockCCapacity = blockCRooms.reduce((acc, r) => acc + r.capacity, 0);

  const blockAEmptyRooms = blockARooms.filter(r => r.status === 'vacant').length;
  const blockBEmptyRooms = blockBRooms.filter(r => r.status === 'vacant').length;
  const blockCEmptyRooms = blockCRooms.filter(r => r.status === 'vacant').length;

  res.json({
    kpis: {
      totalRooms,
      totalBedCapacity,
      totalOccupants,
      vacantBeds,
      occupancyRate,
      maintenanceCount: maintenanceRooms.length,
      fullyOccupiedCount: fullyOccupiedRooms.length,
      partialCount: partiallyOccupiedRooms.length,
      vacantRoomsCount: vacantRooms.length,
      unallocatedStudentsCount: pendingAllocations.length,
      totalRevenueCollected,
      totalPendingFees,
      openTickets,
      boys: {
        totalRooms: blockARooms.length,
        capacity: blockACapacity,
        occupants: blockAOccupants,
        vacantBeds: Math.max(0, blockACapacity - blockAOccupants),
        emptyRooms: blockAEmptyRooms,
        maintenanceRooms: blockARooms.filter(r => r.status === 'maintenance').length
      },
      girls: {
        totalRooms: blockBRooms.length,
        capacity: blockBCapacity,
        occupants: blockBOccupants,
        vacantBeds: Math.max(0, blockBCapacity - blockBOccupants),
        emptyRooms: blockBEmptyRooms,
        maintenanceRooms: blockBRooms.filter(r => r.status === 'maintenance').length
      },
      executive: {
        totalRooms: blockCRooms.length,
        capacity: blockCCapacity,
        occupants: blockCOccupants,
        vacantBeds: Math.max(0, blockCCapacity - blockCOccupants),
        emptyRooms: blockCEmptyRooms,
        maintenanceRooms: blockCRooms.filter(r => r.status === 'maintenance').length
      }
    },
    maintenanceRooms: maintenanceRooms.map(r => ({
      id: r.id,
      number: r.number,
      block: r.block,
      floor: r.floor,
      reason: r.maintenanceReason || 'General Maintenance',
      capacity: r.capacity
    })),
    announcements: db.announcements || []
  });
});

// 2. Rooms API - Detailed Room List with Member Counts and Roommates
app.get('/api/rooms', (req, res) => {
  const db = getDB();
  syncRoomStatuses(db);

  const { block, floor, status } = req.query;

  let filteredRooms = db.rooms;
  if (block && block !== 'all') {
    filteredRooms = filteredRooms.filter(r => r.block.toLowerCase().includes(block.toLowerCase()));
  }
  if (floor && floor !== 'all') {
    filteredRooms = filteredRooms.filter(r => String(r.floor) === String(floor));
  }
  if (status && status !== 'all') {
    filteredRooms = filteredRooms.filter(r => r.status === status);
  }

  const roomsWithDetails = filteredRooms.map(room => {
    const occupants = db.students.filter(s => s.roomId === room.id);
    const availableBeds = Math.max(0, room.capacity - occupants.length);
    return {
      ...room,
      currentOccupantsCount: occupants.length,
      availableBeds,
      isFull: occupants.length >= room.capacity,
      occupants: occupants.map(s => ({
        id: s.id,
        name: s.name,
        rollNo: s.rollNo,
        bedNumber: s.bedNumber,
        department: s.department,
        year: s.year,
        phone: s.phone,
        avatar: s.avatar
      }))
    };
  });

  res.json(roomsWithDetails);
});

// Create a new room
app.post('/api/rooms', (req, res) => {
  const db = getDB();
  const { number, block, floor, type, capacity, pricePerMonth, hasAC, amenities } = req.body;

  if (!number || !capacity) {
    return res.status(400).json({ error: 'Room number and capacity are required' });
  }

  const existing = db.rooms.find(r => r.number === number && r.block === block);
  if (existing) {
    return res.status(400).json({ error: `Room ${number} already exists in ${block}` });
  }

  const newRoom = {
    id: `R${Date.now().toString().slice(-4)}`,
    number: String(number),
    block: block || 'Block A (Boys Hostel)',
    floor: Number(floor) || 1,
    type: type || `${capacity}-Sharing`,
    capacity: Number(capacity),
    pricePerMonth: Number(pricePerMonth) || 5500,
    hasAC: Boolean(hasAC),
    status: 'vacant',
    maintenanceReason: '',
    amenities: amenities || ['Wi-Fi', 'Wardrobe', 'Desk']
  };

  db.rooms.push(newRoom);
  saveDB(db);
  res.status(201).json({ success: true, room: newRoom });
});

// Toggle Room Maintenance status
app.patch('/api/rooms/:id/maintenance', (req, res) => {
  const db = getDB();
  const room = db.rooms.find(r => r.id === req.params.id);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  const { isUnderMaintenance, reason } = req.body;

  if (isUnderMaintenance) {
    room.status = 'maintenance';
    room.maintenanceReason = reason || 'Under scheduled maintenance and repair';

    db.maintenanceTickets.unshift({
      id: `TKT-${Date.now().toString().slice(-4)}`,
      roomId: room.id,
      roomNumber: room.number,
      studentId: null,
      studentName: 'Hostel Management',
      category: 'Room Overhaul',
      title: `Room ${room.number} scheduled maintenance`,
      description: room.maintenanceReason,
      priority: 'Urgent',
      status: 'In Progress',
      assignedStaff: 'Hostel Maintenance Crew',
      createdAt: new Date().toLocaleString(),
      resolvedAt: null
    });
  } else {
    room.maintenanceReason = '';
    const occupants = db.students.filter(s => s.roomId === room.id);
    if (occupants.length >= room.capacity) {
      room.status = 'occupied';
    } else if (occupants.length > 0) {
      room.status = 'partial';
    } else {
      room.status = 'vacant';
    }
  }

  saveDB(db);
  res.json({ success: true, room });
});

// 3. Students API - Student List & Online Registration
app.get('/api/students', (req, res) => {
  const db = getDB();
  const studentsWithRoom = db.students.map(s => {
    const room = db.rooms.find(r => r.id === s.roomId);
    return {
      ...s,
      roomNumber: room ? room.number : 'Not Allocated',
      roomBlock: room ? room.block : '-',
      roomFloor: room ? room.floor : '-'
    };
  });
  res.json(studentsWithRoom);
});

// Online Student Registration
app.post('/api/students/register', (req, res) => {
  const db = getDB();
  const { name, rollNo, email, phone, gender, department, year, guardianName, guardianPhone } = req.body;

  if (!name || !rollNo || !email) {
    return res.status(400).json({ error: 'Name, Roll Number, and Email are required' });
  }

  const existing = db.students.find(s => s.rollNo.toLowerCase() === rollNo.toLowerCase() || s.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'Student with this Roll Number or Email already exists!' });
  }

  const defaultAvatars = [
    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80'
  ];

  const newStudent = {
    id: `STU${Date.now().toString().slice(-4)}`,
    name,
    rollNo: rollNo.toUpperCase(),
    email,
    phone: phone || '',
    gender: gender || 'Male',
    department: department || 'Engineering',
    year: year || '1st Year',
    guardianName: guardianName || 'Guardian',
    guardianPhone: guardianPhone || '',
    roomId: null,
    bedNumber: null,
    allocatedDate: null,
    feeStatus: 'Pending Allocation',
    feeAmount: 0,
    pendingFee: 5000,
    avatar: defaultAvatars[Math.floor(Math.random() * defaultAvatars.length)]
  };

  db.students.push(newStudent);
  saveDB(db);
  res.status(201).json({ success: true, student: newStudent, message: 'Online registration submitted successfully! Awaiting room allocation by warden.' });
});

// 4. Room Allocation Engine
app.post('/api/allocations', (req, res) => {
  const db = getDB();
  const { studentId, roomId, bedNumber } = req.body;

  const student = db.students.find(s => s.id === studentId);
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }

  const room = db.rooms.find(r => r.id === roomId);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  if (room.status === 'maintenance') {
    return res.status(400).json({ error: `Cannot allocate room ${room.number}: Room is currently UNDER MAINTENANCE!` });
  }

  const currentOccupants = db.students.filter(s => s.roomId === room.id && s.id !== student.id);
  if (currentOccupants.length >= room.capacity) {
    return res.status(400).json({ error: `Room ${room.number} is completely full (${room.capacity}/${room.capacity})!` });
  }

  student.roomId = room.id;
  student.bedNumber = bedNumber || `Bed-${String.fromCharCode(65 + currentOccupants.length)}`;
  student.allocatedDate = new Date().toISOString().split('T')[0];
  student.feeAmount = room.pricePerMonth;
  student.pendingFee = 0;
  student.feeStatus = 'Paid';

  syncRoomStatuses(db);
  saveDB(db);

  res.json({
    success: true,
    message: `Student ${student.name} successfully allocated to Room ${room.number} (${student.bedNumber})!`,
    student,
    room
  });
});

// Deallocate / Checkout Student
app.delete('/api/allocations/:studentId', (req, res) => {
  const db = getDB();
  const student = db.students.find(s => s.id === req.params.studentId);
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }

  student.roomId = null;
  student.bedNumber = null;
  student.allocatedDate = null;
  student.feeStatus = 'Checked Out';

  syncRoomStatuses(db);
  saveDB(db);

  res.json({ success: true, message: `Student ${student.name} deallocated from room successfully.` });
});

// 5. Student Profile & Portal View
app.get('/api/student/:id/portal', (req, res) => {
  const db = getDB();
  const student = db.students.find(s => s.id === req.params.id || s.rollNo.toLowerCase() === req.params.id.toLowerCase());

  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }

  let room = null;
  let roommates = [];

  if (student.roomId) {
    room = db.rooms.find(r => r.id === student.roomId);
    roommates = db.students
      .filter(s => s.roomId === student.roomId && s.id !== student.id)
      .map(s => ({
        id: s.id,
        name: s.name,
        rollNo: s.rollNo,
        department: s.department,
        year: s.year,
        bedNumber: s.bedNumber,
        phone: s.phone,
        avatar: s.avatar
      }));
  }

  const studentTickets = db.maintenanceTickets.filter(t => t.studentId === student.id || (room && t.roomId === room.id));
  const studentGatePasses = (db.gatePasses || []).filter(g => g.studentId === student.id);

  res.json({
    student,
    room: room ? {
      ...room,
      currentOccupantsCount: roommates.length + 1,
      totalCapacity: room.capacity
    } : null,
    roommates,
    tickets: studentTickets,
    gatePasses: studentGatePasses,
    announcements: db.announcements
  });
});

// 6. Maintenance & Complaints API
app.get('/api/maintenance', (req, res) => {
  const db = getDB();
  res.json(db.maintenanceTickets);
});

app.post('/api/maintenance', (req, res) => {
  const db = getDB();
  const { roomId, studentId, category, title, description, priority } = req.body;

  let roomNumber = 'General';
  let studentName = 'Hostel Staff';

  if (roomId) {
    const room = db.rooms.find(r => r.id === roomId || r.number === roomId);
    if (room) roomNumber = room.number;
  }

  if (studentId) {
    const stu = db.students.find(s => s.id === studentId);
    if (stu) {
      studentName = stu.name;
      if (!roomId && stu.roomId) {
        const room = db.rooms.find(r => r.id === stu.roomId);
        if (room) roomNumber = room.number;
      }
    }
  }

  const newTicket = {
    id: `TKT-${Date.now().toString().slice(-4)}`,
    roomId: roomId || null,
    roomNumber,
    studentId: studentId || null,
    studentName,
    category: category || 'General Maintenance',
    title: title || 'Maintenance Request',
    description: description || '',
    priority: priority || 'Medium',
    status: 'Pending',
    assignedStaff: 'Unassigned',
    createdAt: new Date().toLocaleString(),
    resolvedAt: null
  };

  db.maintenanceTickets.unshift(newTicket);
  saveDB(db);

  res.status(201).json({ success: true, ticket: newTicket });
});

app.patch('/api/maintenance/:id', (req, res) => {
  const db = getDB();
  const ticket = db.maintenanceTickets.find(t => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket not found' });
  }

  const { status, assignedStaff } = req.body;
  if (status) ticket.status = status;
  if (assignedStaff) ticket.assignedStaff = assignedStaff;
  if (status === 'Resolved') {
    ticket.resolvedAt = new Date().toLocaleString();
  }

  saveDB(db);
  res.json({ success: true, ticket });
});

// 7. Mess & Food Dining Module API
app.get('/api/mess', (req, res) => {
  const db = getDB();
  res.json(db.messMenu || []);
});

app.post('/api/mess/rebate', (req, res) => {
  const { studentName, startDate, endDate, reason } = req.body;
  res.json({
    success: true,
    message: `Mess rebate application from ${startDate} to ${endDate} submitted for ${studentName}. Discount will reflect in next term invoice!`
  });
});

// 8. Gate Pass & Leave Application Module API
app.get('/api/gatepass', (req, res) => {
  const db = getDB();
  res.json(db.gatePasses || []);
});

app.post('/api/gatepass', (req, res) => {
  const db = getDB();
  const { studentId, destination, departureDate, returnDate, reason } = req.body;

  const student = db.students.find(s => s.id === studentId);
  const room = student && student.roomId ? db.rooms.find(r => r.id === student.roomId) : null;

  const newPass = {
    id: `GP-${Date.now().toString().slice(-4)}`,
    studentId: student ? student.id : 'STU101',
    studentName: student ? student.name : 'Resident',
    rollNo: student ? student.rollNo : '21CS101',
    roomNumber: room ? room.number : 'General',
    destination,
    departureDate,
    returnDate,
    reason,
    status: 'Pending',
    wardenRemarks: '',
    appliedAt: new Date().toLocaleString()
  };

  if (!db.gatePasses) db.gatePasses = [];
  db.gatePasses.unshift(newPass);
  saveDB(db);

  res.status(201).json({ success: true, gatePass: newPass });
});

app.patch('/api/gatepass/:id/status', (req, res) => {
  const db = getDB();
  const pass = (db.gatePasses || []).find(g => g.id === req.params.id);
  if (!pass) return res.status(404).json({ error: 'Gate pass not found' });

  pass.status = req.body.status;
  pass.wardenRemarks = req.body.remarks || 'Reviewed by warden';
  saveDB(db);

  res.json({ success: true, gatePass: pass });
});

// 9. Daily Night Attendance Log Module API
app.get('/api/attendance', (req, res) => {
  const db = getDB();
  res.json(db.attendance || []);
});

// 10. Visitor Log Module API
app.get('/api/visitors', (req, res) => {
  const db = getDB();
  res.json(db.visitors || []);
});

app.post('/api/visitors', (req, res) => {
  const db = getDB();
  const { visitorName, phone, relation, studentName, roomNumber, purpose } = req.body;

  const newVisitor = {
    id: `VIS-${Date.now().toString().slice(-4)}`,
    visitorName,
    phone,
    relation,
    studentName,
    roomNumber,
    checkIn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    checkOut: 'Inside Campus',
    purpose
  };

  if (!db.visitors) db.visitors = [];
  db.visitors.unshift(newVisitor);
  saveDB(db);

  res.status(201).json({ success: true, visitor: newVisitor });
});

// Demo Data Reset
app.post('/api/reset-demo', (req, res) => {
  saveDB(initialData);
  res.json({ success: true, message: 'Database reset to default demo data successfully!' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`====================================================`);
  console.log(`🚀 TeleDormitory Smart Portal is LIVE on Unique Port!`);
  console.log(`📡 Local Access   : http://localhost:${PORT}`);
  console.log(`📱 Mobile/Network : http://10.161.154.139:${PORT}`);
  console.log(`🏢 Modules: 62+ Rooms, Mess, GatePass, Attendance & Visitors!`);
  console.log(`====================================================`);
});
