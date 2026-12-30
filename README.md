# Event Management Portal

A full-stack Event Management Portal built with Node.js, Express, Sequelize (MySQL), Redis, and React (Vite). Admins can manage events (with multiple photos, scheduled publish date/time, published/waiting filters, temporary/permanent delete with restore), nested categories, and registered users. Users can register, log in (single active device at a time), and browse published events in their local time zone.

## Requirements

- Node.js (v18+) and npm
- MySQL (or MariaDB)
- Redis _(optional — falls back to MySQL if not running)_

## Setup Steps

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd event-management-portal
```

### 2. Backend Setup

1. Go to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm i
   ```
3. Add the `.env` file by copying `.env.example` and updating your database/secret values:
   ```bash
   cp .env.example .env
   ```
   _(On Windows PowerShell: `Copy-Item .env.example .env`)_
4. Create the MySQL database:
   ```sql
   CREATE DATABASE management_portal;
   ```
5. Run the seed file (creates tables, default super admin, and default categories):
   ```bash
   npm run seed
   ```
6. Start the backend server:
   ```bash
   npm run dev
   ```
   _(Backend runs on `http://localhost:8080`)_

**Default Super Admin Credentials:**

- Email: `superadmin@example.com`
- Password: `SuperAdmin@123`

### 3. Frontend Setup

1. Go to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm i
   ```
3. Add the `.env` file by copying `.env.example`:
   ```bash
   cp .env.example .env
   ```
   _(On Windows PowerShell: `Copy-Item .env.example .env`)_
4. Start the frontend server:
   ```bash
   npm run dev
   ```
   _(Frontend runs on `http://localhost:5173`)_

## Functionalities Done

- **Authentication**
  - User registration, login, and logout (with password show/hide toggle)
  - Admin login with JWT authentication
  - Single-device user session enforcement with confirmation modal to log out other device and log in
- **Event Management (Admin)**
  - Create, view, edit, and list events with title, description, category, multiple photo uploads (up to 10 images), and publish date/time
  - Photos stored as filenames in the database and returned with full `BASE_URL` image links
  - Past dates disabled on publish date/time picker and rejected on backend validation
  - Filter by category (including subcategories) and **Published / Not Published (Waiting)** status
  - Shows creator info (`Created By`), photo count, and dedicated Event Detail page
  - Temporary delete (Move to Trash), Restore, and Permanent delete (removes database row and uploaded photos) with confirmation modal
- **Nested Categories (Admin)**
  - Dedicated Categories page with expandable nested tree structure
  - Add root categories or subcategories inside any category, edit/move (with duplicate and cycle checks), delete safely, and search
- **Users Management (Admin)**
  - Separate Users menu showing registered users with search, status filter, sorting, and pagination
- **User Portal**
  - Login-required event discovery portal showing only active and published events (`publishAt <= NOW()`)
  - Search, dynamic category filter pills, sorting, pagination, and dedicated Event Detail page with photo carousel
  - Publish times stored in UTC and displayed in the user's local browser time zone
- **General**
  - Input validation across backend and frontend
  - Global API rate limiter and Redis caching with MySQL fallback
  - Single unified seed command (`npm run seed`)
