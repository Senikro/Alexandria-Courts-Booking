# ⚽ AlexPitch — Alexandria Sports Court Booking System

A full-stack web application designed for discovering and booking football (**5v5** & **7v7**) and **padel** courts across Alexandria, Egypt. Players can browse venues by sport, neighborhood, and pitch format, view real-time slot availability, reserve even-hour sessions (`2, 4, 6, 8` hours) with dynamic pricing, and view or cancel their bookings with a mandatory cancellation reason. Administrators have access to a protected **Manage** dashboard to create, edit, and delete courts as well as monitor or delete bookings.

---

## 👥 Team Members

| Full Name | Student ID | Main Contribution |
| :--- | :--- | :--- |
| **Omar Mohammed Mohammed Abdrabou** | `2406241495` | Full-Stack Architecture, Authentication & RBAC, Booking Validation Engine & Database Seeding |
| **mohammed mohammed fawzy elhofi** | `2406247437` | Frontend Layout, Navigation & Dark/Light Mode Theme |
| **mazen mahmoud ahmed roshdy** | `2406242620` | Courts Listing, Search & Filtering Functionality |
| **youssef ahmed youssef eldafrawy** | `2406247794` | Court Details View, Image Slider & Dynamic 5v5/7v7 Pricing |
| **kareem abady mahoud ali** | `2406242074` | My Bookings Page, Mandatory Cancellation Flow & Admin CRUD Panel |

---

## 🛠️ Tech Stack

### Front-End
- **HTML5** (Multi-page structure: `login.html`, `index.html`, `football.html`, `padel.html`, `court-details.html`, `my-bookings.html`, `manage.html`)
- **CSS3** (CSS variables for Dark/Light theme switching, responsive grids, modals, and custom components)
- **Vanilla JavaScript (ES6+)** (DOM manipulation, `Fetch API`, `localStorage` session/role handling, dynamic slot rendering)

### Back-End & Database
- **Node.js** & **Express.js** (RESTful API routes, static file serving, role-based middleware)
- **MongoDB** & **Mongoose** (`Court`, `Booking`, and `User` schemas, relational population, database seeding script)
- **Security & Config:** `crypto` (`SHA-256` password hashing), `cors`, `dotenv`

---

## 🚀 How to Run Locally

### 1. Prerequisites & Installations
Make sure you have the following installed on your machine:
- **Node.js** (v18 or newer recommended)
- **MongoDB Community Server** (running locally on `mongodb://127.0.0.1:27017`)

### 2. Environment Variables
Create a `.env` file inside the `backend/` folder (`backend/.env`) with these variables:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/alex_courts
