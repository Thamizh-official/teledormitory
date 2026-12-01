# 🏢 TeleDormitory — Pure Node.js Smart Hostel System

**TeleDormitory** is a zero-database-server hostel operations suite built entirely with **Node.js**, **Express 5**, **JSON flat-file persistence (`db.json`)**, and a Vanilla JavaScript frontend—managing a pre-seeded **62-room, 153-bed** campus facility on port **`7777`**.

![Node.js](https://img.shields.io/badge/Node.js-CommonJS-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.2-000000?style=flat-square&logo=express)
![Persistence](https://img.shields.io/badge/Storage-JSON_(db.json)-F59E0B?style=flat-square)
![Port](https://img.shields.io/badge/Default_Port-7777-2563EB?style=flat-square)

---

## 🏘️ Facility Layout (`db.js`)

On initialization, `db.js` generates and persists a 62-room campus layout:
- **Block A (Boys Hostel):** 30 rooms across Floors 1–3 (`A101`–`A310`)
- **Block B (Girls Hostel):** 20 rooms across Floors 1–2 (`B101`–`B210`)
- **Block C (Executive Block):** 12 rooms across Floors 1–2 (`C101`–`C206`, Single Deluxe & 2-Sharing Premium)

---

## 🧩 8 Operational Modules

1. **62-Room Matrix & Live Capacity (`/api/rooms`)** — Filter rooms by block, floor, and occupancy status (`vacant`, `partial`, `occupied`, `maintenance`) with bed counts and occupant rosters.
2. **Student Resident Portal & Self-Registration** — Register students with roll number, department, year, and guardian info; inspect assigned room, bed number, and roommates.
3. **Maintenance & Room Lock Work-Orders** — Lock rooms for repair with custom maintenance reasons and track categorized repair tickets.
4. **7-Day Hostel Mess & Dining Schedule** — Full Monday–Sunday menu covering Breakfast, Lunch, Snacks, and Dinner.
5. **Digital Gate Pass & Leave Permission** — Outing/home-leave requests with destination, return times, and warden approval remarks.
6. **Night Curfew Headcount & Attendance** — Block-wise nightly roll-call tracking across Boys, Girls, and Executive blocks.
7. **Campus Visitor Entry Register** — Log parent and authorized guest visits tied to student rooms.
8. **Executive Overview & Analytics (`/api/overview`)** — Real-time KPIs for occupancy percentage, vacant beds, collected vs. pending fees, open tickets, and block-level breakdowns.

---

## 📁 Repository Layout

```text
teledormitory/
├── public/
│   ├── index.html          # Multi-module frontend UI
│   ├── app.js              # Client API bindings & interactive charts
│   └── style.css           # Dashboard styling
├── db.js                   # 62-room generator, state sync & JSON persistence helper
├── db.json                 # Local JSON datastore
├── server.js               # Express 5 REST API & static file server (port 7777)
├── package.json            # Express & CORS dependencies
└── run.bat / RUN_ON_ANY_PC.bat
```

---

## ▶️ Getting Started

### Standard Node.js Launch

```bash
# 1. Install dependencies
npm install

# 2. Start the server (listens on PORT or 7777)
node server.js
```

Open **`http://localhost:7777`** in your browser.

### Windows Launcher

Double-click **`run.bat`** or **`RUN_ON_ANY_PC.bat`** to set `PORT=7777`, launch `node.exe server.js`, and open `http://127.0.0.1:7777`.

---

## ⚙️ Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `7777` | Port used by Express in `server.js` |
