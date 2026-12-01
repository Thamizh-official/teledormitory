const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'db.json');

// Helper to generate 62 realistic rooms
function generateRooms() {
  const rooms = [];
  const configs = [
    { block: 'Block A (Boys Hostel)', prefix: 'A', floors: [
      { floor: 1, count: 10 },
      { floor: 2, count: 10 },
      { floor: 3, count: 10 }
    ]},
    { block: 'Block B (Girls Hostel)', prefix: 'B', floors: [
      { floor: 1, count: 10 },
      { floor: 2, count: 10 }
    ]},
    { block: 'Block C (Executive Block)', prefix: 'C', floors: [
      { floor: 1, count: 6 },
      { floor: 2, count: 6 }
    ]}
  ];

  configs.forEach(conf => {
    conf.floors.forEach(f => {
      for (let i = 1; i <= f.count; i++) {
        const num = `${f.floor}${String(i).padStart(2, '0')}`;
        const id = `${conf.prefix}${num}`;
        
        // Vary sharing type and amenities
        let capacity = 2;
        let type = "2-Sharing";
        let price = 6500;
        let hasAC = true;

        if (conf.prefix === 'C') {
          // Executive block has single and deluxe 2-sharing
          if (i % 2 === 1) {
            capacity = 1;
            type = "Single Deluxe";
            price = 9500;
          } else {
            capacity = 2;
            type = "2-Sharing Premium";
            price = 7800;
          }
          hasAC = true;
        } else {
          if (i % 3 === 0) {
            capacity = 3;
            type = "3-Sharing";
            price = 5200;
            hasAC = false;
          } else if (i % 5 === 0) {
            capacity = 4;
            type = "4-Sharing Standard";
            price = 4200;
            hasAC = false;
          } else {
            capacity = 2;
            type = "2-Sharing Comfort";
            price = 6500;
            hasAC = (i % 2 === 0);
          }
        }

        // Specific maintenance rooms
        let status = "vacant";
        let maintenanceReason = "";
        
        if (id === 'A103') {
          status = "maintenance";
          maintenanceReason = "AC cooling compressor leakage & electrical rewiring";
        } else if (id === 'A204') {
          status = "maintenance";
          maintenanceReason = "Bathroom main plumbing pipe burst repair";
        } else if (id === 'A308') {
          status = "maintenance";
          maintenanceReason = "Tile re-grouting and ceiling repainting work";
        } else if (id === 'B106') {
          status = "maintenance";
          maintenanceReason = "Window sliding mesh replacement & carpentry";
        } else if (id === 'B202') {
          status = "maintenance";
          maintenanceReason = "Water geyser element replacement";
        } else if (id === 'C104') {
          status = "maintenance";
          maintenanceReason = "Balcony waterproofing & smart door lock repair";
        }

        rooms.push({
          id,
          number: num,
          block: conf.block,
          floor: f.floor,
          type,
          capacity,
          pricePerMonth: price,
          hasAC,
          status,
          maintenanceReason,
          amenities: hasAC 
            ? ["Split AC", "Attached Washroom", "High-speed Wi-Fi", "Study Desk", "Balcony"] 
            : ["Individual Wardrobe", "High-speed Wi-Fi", "Study Desk", "Ceiling Fan"]
        });
      }
    });
  });

  return rooms;
}

// 40+ Pre-populated realistic students
function generateStudents() {
  const avatars = [
    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80"
  ];

  const studentList = [
    // Room A101 (2 sharing - Full)
    { id: "STU101", name: "Tamil Selvan", rollNo: "21CS101", gender: "Male", dept: "Computer Science", year: "3rd Year", roomId: "A101", bed: "Bed-A", fee: 6500, due: 0, phone: "+91 98401 23456", guardian: "M. Kumar", guardianPhone: "+91 94441 55667" },
    { id: "STU102", name: "Karthik Raj", rollNo: "21CS108", gender: "Male", dept: "Computer Science", year: "3rd Year", roomId: "A101", bed: "Bed-B", fee: 6500, due: 0, phone: "+91 98402 34567", guardian: "R. Rajan", guardianPhone: "+91 94442 66778" },
    
    // Room A102 (3 sharing - Partial 2/3)
    { id: "STU103", name: "Sanjay Kumar", rollNo: "22IT145", gender: "Male", dept: "Information Tech", year: "2nd Year", roomId: "A102", bed: "Bed-A", fee: 5200, due: 0, phone: "+91 98403 45678", guardian: "K. Mohan", guardianPhone: "+91 94443 77889" },
    { id: "STU104", name: "Praveen V", rollNo: "22IT150", gender: "Male", dept: "Information Tech", year: "2nd Year", roomId: "A102", bed: "Bed-B", fee: 5200, due: 1200, phone: "+91 98404 11223", guardian: "V. Vijay", guardianPhone: "+91 94444 11223" },
    
    // Room A201 (2 sharing - Full)
    { id: "STU105", name: "Arun Prakash", rollNo: "22EC202", gender: "Male", dept: "Electronics & Comm", year: "2nd Year", roomId: "A201", bed: "Bed-A", fee: 6500, due: 0, phone: "+91 98405 67890", guardian: "P. Sundar", guardianPhone: "+91 94445 88990" },
    { id: "STU106", name: "Vijay Sethu", rollNo: "23ME310", gender: "Male", dept: "Mechanical Engg", year: "1st Year", roomId: "A201", bed: "Bed-B", fee: 6500, due: 0, phone: "+91 98406 78901", guardian: "S. Sethuraman", guardianPhone: "+91 94446 99001" },

    // Room A202 (2 sharing - Partial 1/2)
    { id: "STU107", name: "Gokul Nath", rollNo: "23CS205", gender: "Male", dept: "Computer Science", year: "1st Year", roomId: "A202", bed: "Bed-A", fee: 6500, due: 0, phone: "+91 98407 89012", guardian: "G. Natarajan", guardianPhone: "+91 94447 11234" },

    // Room A203 (3 sharing - Full 3/3)
    { id: "STU108", name: "Hari Prasath", rollNo: "21EE105", gender: "Male", dept: "Electrical Engg", year: "3rd Year", roomId: "A203", bed: "Bed-A", fee: 5200, due: 0, phone: "+91 98408 11111", guardian: "P. Prasath", guardianPhone: "+91 94448 11111" },
    { id: "STU109", name: "Manoj Kumar", rollNo: "21EE109", gender: "Male", dept: "Electrical Engg", year: "3rd Year", roomId: "A203", bed: "Bed-B", fee: 5200, due: 0, phone: "+91 98409 22222", guardian: "K. Kumar", guardianPhone: "+91 94449 22222" },
    { id: "STU110", name: "Deepak Raj", rollNo: "21EE115", gender: "Male", dept: "Electrical Engg", year: "3rd Year", roomId: "A203", bed: "Bed-C", fee: 5200, due: 0, phone: "+91 98410 33333", guardian: "R. Raj", guardianPhone: "+91 94450 33333" },

    // Room A301 (2 sharing - Full)
    { id: "STU111", name: "Naveen Balaji", rollNo: "22AD101", gender: "Male", dept: "AI & Data Science", year: "2nd Year", roomId: "A301", bed: "Bed-A", fee: 6500, due: 0, phone: "+91 98411 44444", guardian: "B. Balaji", guardianPhone: "+91 94451 44444" },
    { id: "STU112", name: "Roshan Ali", rollNo: "22AD108", gender: "Male", dept: "AI & Data Science", year: "2nd Year", roomId: "A301", bed: "Bed-B", fee: 6500, due: 0, phone: "+91 98412 55555", guardian: "A. Ali", guardianPhone: "+91 94452 55555" },

    // Room B101 (Girls Block - 2 sharing Full)
    { id: "STU113", name: "Pooja Sharma", rollNo: "22CS215", gender: "Female", dept: "Computer Science", year: "2nd Year", roomId: "B101", bed: "Bed-A", fee: 6500, due: 0, phone: "+91 98413 66666", guardian: "V. Sharma", guardianPhone: "+91 94453 66666" },
    { id: "STU114", name: "Divya Natesan", rollNo: "22CS219", gender: "Female", dept: "Computer Science", year: "2nd Year", roomId: "B101", bed: "Bed-B", fee: 6500, due: 0, phone: "+91 98414 77777", guardian: "N. Natesan", guardianPhone: "+91 94454 77777" },

    // Room B102 (Girls Block - 2 sharing Partial 1/2)
    { id: "STU115", name: "Ananya Iyer", rollNo: "23BT102", gender: "Female", dept: "Biotechnology", year: "1st Year", roomId: "B102", bed: "Bed-A", fee: 6500, due: 0, phone: "+91 98415 88888", guardian: "S. Iyer", guardianPhone: "+91 94455 88888" },

    // Room B201 (Girls Block - 2 sharing Full)
    { id: "STU116", name: "Keerthana R", rollNo: "21EC140", gender: "Female", dept: "Electronics & Comm", year: "3rd Year", roomId: "B201", bed: "Bed-A", fee: 6500, due: 0, phone: "+91 98416 99999", guardian: "R. Ravichandran", guardianPhone: "+91 94456 99999" },
    { id: "STU117", name: "Meera Krishnan", rollNo: "21EC145", gender: "Female", dept: "Electronics & Comm", year: "3rd Year", roomId: "B201", bed: "Bed-B", fee: 6500, due: 0, phone: "+91 98417 00001", guardian: "K. Krishnan", guardianPhone: "+91 94457 00001" },

    // Room C101 (Executive Single - Full)
    { id: "STU118", name: "Dr. Vikram Adithya", rollNo: "PHD2201", gender: "Male", dept: "Robotics Research", year: "Research Scholar", roomId: "C101", bed: "Single Bed", fee: 9500, due: 0, phone: "+91 98418 00002", guardian: "Self / Sponsor", guardianPhone: "+91 94458 00002" },

    // Room C102 (Executive 2-Sharing - Partial 1/2)
    { id: "STU119", name: "Siddharth Verma", rollNo: "21MBA05", gender: "Male", dept: "School of Management", year: "2nd Year", roomId: "C102", bed: "Bed-A", fee: 7800, due: 0, phone: "+91 98419 00003", guardian: "V. Verma", guardianPhone: "+91 94459 00003" },

    // Unallocated Students waiting for room assignment (Registered Online!)
    { id: "STU120", name: "Dinesh Varman", rollNo: "24AI104", gender: "Male", dept: "Artificial Intelligence", year: "1st Year", roomId: null, bed: null, fee: 0, due: 5000, phone: "+91 98420 00004", guardian: "T. Varman", guardianPhone: "+91 94460 00004" },
    { id: "STU121", name: "Sneha Ram", rollNo: "24EC112", gender: "Female", dept: "Electronics & Comm", year: "1st Year", roomId: null, bed: null, fee: 0, due: 6500, phone: "+91 98421 00005", guardian: "R. Raman", guardianPhone: "+91 94461 00005" },
    { id: "STU122", name: "Ashwin Balan", rollNo: "24ME120", gender: "Male", dept: "Mechanical Engg", year: "1st Year", roomId: null, bed: null, fee: 0, due: 4200, phone: "+91 98422 00006", guardian: "B. Balan", guardianPhone: "+91 94462 00006" },
    { id: "STU123", name: "Harini Sundaram", rollNo: "24CS230", gender: "Female", dept: "Computer Science", year: "1st Year", roomId: null, bed: null, fee: 0, due: 6500, phone: "+91 98423 00007", guardian: "S. Sundaram", guardianPhone: "+91 94463 00007" },
    { id: "STU124", name: "Yogeshwaran T", rollNo: "24CE102", gender: "Male", dept: "Civil Engineering", year: "1st Year", roomId: null, bed: null, fee: 0, due: 5200, phone: "+91 98424 00008", guardian: "T. Thangaraj", guardianPhone: "+91 94464 00008" }
  ];

  return studentList.map((s, idx) => ({
    id: s.id,
    name: s.name,
    rollNo: s.rollNo,
    email: `${s.name.toLowerCase().replace(/[^a-z]/g, '')}@dorm.edu`,
    phone: s.phone,
    gender: s.gender,
    department: s.dept,
    year: s.year,
    guardianName: s.guardian,
    guardianPhone: s.guardianPhone,
    roomId: s.roomId,
    bedNumber: s.bed,
    allocatedDate: s.roomId ? "2026-08-01" : null,
    feeStatus: s.roomId ? (s.due > 0 ? "Partial" : "Paid") : "Pending Allocation",
    feeAmount: s.fee,
    pendingFee: s.due,
    avatar: avatars[idx % avatars.length]
  }));
}

// Full 7-Day Mess Menu Module
function generateMessMenu() {
  return [
    { day: "Monday", breakfast: "Idli, Medu Vada, Sambar, Coconut Chutney, Tea/Coffee", lunch: "Steamed Rice, Mor Kulambu, Potato Fry, Curd, Appalam", snacks: "Pani Puri / Samosa & Tea", dinner: "Chapati, Paneer Butter Masala, Jeera Rice, Dal" },
    { day: "Tuesday", breakfast: "Puri Masala, Banana, Boiled Egg / Sprouts, Coffee", lunch: "Variety Rice (Lemon & Tomato), Potato Chips, Curd Rice", snacks: "Veg Puff & Masala Chai", dinner: "Dosa, Sambar, Tomato Thokku, Warm Milk" },
    { day: "Wednesday", breakfast: "Ven Pongal, Medu Vada, Gothsu, Filter Coffee", lunch: "South Indian Meals (Sambar, Rasam, Kootu, Poriyal, Curd)", snacks: "Sweet Corn & Filter Coffee", dinner: "Veg / Chicken Biryani, Onion Raita, Brinjal Curry, Ice Cream" },
    { day: "Thursday", breakfast: "Rava Upma, Coconut Chutney, Kesari, Tea", lunch: "Rice, Poondu Rasam, Karakozhambu, Cabbage Poriyal, Buttermilk", snacks: "Sundal, Banana & Tea", dinner: "Parotta, Veg Kurma / Salna, Fried Rice" },
    { day: "Friday", breakfast: "Aloo Paratha, Curd, Pickle, Coffee", lunch: "Biryani Rice, Dal Tadka, Gobi Manchurian, Curd", snacks: "Bajjis (Onion/Mirchi) & Ginger Tea", dinner: "Chapati, Mushroom Gravy, Ghee Rice, Kheer" },
    { day: "Saturday", breakfast: "Appam with Coconut Milk / Veg Kurma, Tea", lunch: "Meals, Drumstick Sambar, Yam Fry, Rasam, Curd", snacks: "Bread Omelette / Veg Sandwich", dinner: "Idiyappam, Veg Kurma, Coconut Milk, Fruits" },
    { day: "Sunday", breakfast: "Masala Dosa, White Chutney, Podi, Coffee", lunch: "Special Feast (Biryani, Paneer 65, Raita, Gulab Jamun)", snacks: "Biscuits & Filter Coffee", dinner: "Phulka, Dal Makhani, Pulao, Curd" }
  ];
}

// Student Gate Pass / Outing & Leave Permission Module
function generateGatePasses() {
  return [
    { id: "GP-101", studentId: "STU101", studentName: "Tamil Selvan", rollNo: "21CS101", roomNumber: "101", destination: "Home (Salem)", departureDate: "2026-10-06 05:00 PM", returnDate: "2026-10-08 08:00 PM", reason: "Attending sister's wedding ceremony", status: "Approved", wardenRemarks: "Approved by Chief Warden. Parent consent verified.", appliedAt: "2026-10-04 10:00 AM" },
    { id: "GP-102", studentId: "STU103", studentName: "Sanjay Kumar", rollNo: "22IT145", roomNumber: "102", destination: "Local Market / City", departureDate: "2026-10-05 04:00 PM", returnDate: "2026-10-05 08:30 PM", reason: "Buying academic project components", status: "Pending", wardenRemarks: "", appliedAt: "2026-10-04 02:30 PM" },
    { id: "GP-103", studentId: "STU113", studentName: "Pooja Sharma", rollNo: "22CS215", roomNumber: "101", destination: "Home (Bangalore)", departureDate: "2026-10-10 06:00 AM", returnDate: "2026-10-13 09:00 PM", reason: "Festival vacation with family", status: "Approved", wardenRemarks: "Granted. Parent phone confirmation received.", appliedAt: "2026-10-03 04:15 PM" }
  ];
}

// Daily Hostel Night Attendance Log Module
function generateAttendance() {
  return [
    { block: "Block A (Boys)", totalStudents: 12, present: 11, onLeave: 1, absent: 0, date: "2026-10-04", checkedBy: "Warden Murugesan" },
    { block: "Block B (Girls)", totalStudents: 5, present: 5, onLeave: 0, absent: 0, date: "2026-10-04", checkedBy: "Warden Saranya" },
    { block: "Block C (Executive)", totalStudents: 2, present: 2, onLeave: 0, absent: 0, date: "2026-10-04", checkedBy: "Resident Manager" }
  ];
}

// Campus Visitor / Guest Log Module
function generateVisitors() {
  return [
    { id: "VIS-101", visitorName: "M. Kumar", phone: "+91 94441 55667", relation: "Father", studentName: "Tamil Selvan (21CS101)", roomNumber: "101", checkIn: "2026-10-04 11:30 AM", checkOut: "2026-10-04 02:00 PM", purpose: "Visiting student and submitting term fee" },
    { id: "VIS-102", visitorName: "R. Rajan", phone: "+91 94442 66778", relation: "Father", studentName: "Karthik Raj (21CS108)", roomNumber: "101", checkIn: "2026-10-04 12:15 PM", checkOut: "2026-10-04 01:45 PM", purpose: "Delivered winter clothing" }
  ];
}

// Maintenance Tickets
function generateMaintenanceTickets() {
  return [
    { id: "TKT-101", roomId: "A103", roomNumber: "103", studentId: null, studentName: "Warden Inspection", category: "Electrical / AC", title: "AC cooling compressor leakage & electrical rewiring", description: "Unit is sparking during peak voltage. Entire circuit needs rewiring.", priority: "Urgent", status: "In Progress", assignedStaff: "Murugan (Lead Electrician)", createdAt: "2026-10-02 10:30 AM", resolvedAt: null },
    { id: "TKT-102", roomId: "A204", roomNumber: "204", studentId: null, studentName: "Hostel Maintenance", category: "Plumbing", title: "Bathroom main plumbing pipe burst repair", description: "Heavy leakage into floor below. Water line isolated.", priority: "Urgent", status: "In Progress", assignedStaff: "Ramesh (Plumber)", createdAt: "2026-10-03 04:15 PM", resolvedAt: null },
    { id: "TKT-103", roomId: "A102", roomNumber: "102", studentId: "STU103", studentName: "Sanjay Kumar", category: "Wi-Fi & Internet", title: "Wi-Fi signal weak in corner bed", description: "Repeater on 1st floor wing has frequent packet loss.", priority: "Medium", status: "In Progress", assignedStaff: "Campus Network Team", createdAt: "2026-10-03 08:20 PM", resolvedAt: null },
    { id: "TKT-104", roomId: "A308", roomNumber: "308", studentId: null, studentName: "Annual Audit", category: "Civil & Painting", title: "Tile re-grouting and ceiling repainting work", description: "Minor ceiling peeling, whitewash scheduled.", priority: "Low", status: "In Progress", assignedStaff: "Civil Contractors", createdAt: "2026-10-04 09:00 AM", resolvedAt: null },
    { id: "TKT-105", roomId: "B106", roomNumber: "106", studentId: null, studentName: "Warden Saranya", category: "Carpentry", title: "Window sliding mesh replacement & carpentry", description: "Window screen torn, replacing before monsoon.", priority: "Medium", status: "In Progress", assignedStaff: "Kannan (Carpenter)", createdAt: "2026-10-04 11:30 AM", resolvedAt: null },
    { id: "TKT-106", roomId: "B202", roomNumber: "202", studentId: null, studentName: "Routine Check", category: "Geyser / Electrical", title: "Water geyser element replacement", description: "Heating coil tripping the RCB switch.", priority: "Urgent", status: "Pending", assignedStaff: "Murugan (Electrician)", createdAt: "2026-10-04 01:15 PM", resolvedAt: null },
    { id: "TKT-107", roomId: "C104", roomNumber: "104", studentId: null, studentName: "Hostel Office", category: "Smart Lock & Security", title: "Balcony waterproofing & smart door lock repair", description: "Keypad sensor unresponsive, lock reprogram required.", priority: "Medium", status: "Pending", assignedStaff: "Access Control Tech", createdAt: "2026-10-04 03:00 PM", resolvedAt: null }
  ];
}

const initialData = {
  hostelInfo: {
    name: "TeleDormitory Premium Living",
    tagline: "Smart Campus & Residential Hostel Management Platform",
    address: "Campus Zone A, University Boulevard",
    totalCapacity: 140,
    contactEmail: "admin@teledormitory.com",
    contactPhone: "+91 98765 43210"
  },
  rooms: generateRooms(),
  students: generateStudents(),
  maintenanceTickets: generateMaintenanceTickets(),
  messMenu: generateMessMenu(),
  gatePasses: generateGatePasses(),
  attendance: generateAttendance(),
  visitors: generateVisitors(),
  announcements: [
    { id: "ANN-1", title: "Quarterly Room & Safety Maintenance Inspection", content: "Scheduled electrical, plumbing, and fire safety audits are ongoing across Blocks A, B, and C.", date: "2026-10-04", author: "Hostel Chief Warden" },
    { id: "ANN-2", title: "Special Weekend Feast & Mess Rebate Form Open", content: "Sunday special lunch menu published. Students traveling on leave can submit mess rebate online.", date: "2026-10-03", author: "Mess Committee" },
    { id: "ANN-3", title: "Gate Pass & Night Curfew Advisory", content: "Night curfew is strictly 9:30 PM. Apply for digital gate pass at least 6 hours in advance.", date: "2026-10-01", author: "Hostel Admin Office" }
  ]
};

function getDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    // If old db had few rooms, update to the 62 rooms version
    if (!parsed.rooms || parsed.rooms.length < 50) {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
      return initialData;
    }
    return parsed;
  } catch (e) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
}

function saveDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Sync room status based on occupants & maintenance flag
function syncRoomStatuses(db) {
  db.rooms.forEach(room => {
    const occupants = db.students.filter(s => s.roomId === room.id);
    if (room.status === 'maintenance') {
      return;
    }
    if (occupants.length >= room.capacity) {
      room.status = 'occupied';
    } else if (occupants.length > 0) {
      room.status = 'partial';
    } else {
      room.status = 'vacant';
    }
  });
}

module.exports = {
  getDB,
  saveDB,
  syncRoomStatuses,
  initialData,
  generateRooms,
  generateStudents
};
