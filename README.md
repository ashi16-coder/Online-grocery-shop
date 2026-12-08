# FreshMart

FreshMart is a full-stack online grocery application built with React, Express, MySQL, JWT, and bcrypt.

## Prerequisites

- Node.js 18 or newer
- MySQL 8 or MariaDB
- npm

## 1. Create the database

Run the SQL file:

```powershell
mysql -u root -p < "database/freshmart.sql"
```

On Windows, run this command from PowerShell without shell script syntax if your MySQL binary is not in `PATH`.

Update `backend/.env` with the MySQL credentials:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=freshmart_db
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
PORT=5000
FRONTEND_URL=http://localhost:5173
```

## 2. Install dependencies

From the project root:

```powershell
npm install
npm.cmd --prefix backend install
npm.cmd --prefix frontend install
```

## 3. Create the admin account

From the project root:

```powershell
npm.cmd --prefix backend run create-admin
```

Default admin credentials:

- Email: `admin@freshmart.com`
- Password: `Admin@123`

Override them before running the script with `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` environment variables.

## 4. Start the application

Run backend and frontend in separate terminals:

```powershell
npm.cmd --prefix backend run dev
```

```powershell
npm.cmd --prefix frontend run dev
```

Open `http://localhost:5173`.

## 5. Production build

```powershell
npm.cmd run build
$env:NODE_ENV="production"
npm.cmd --prefix backend start
```

The backend serves the built frontend and API together on `http://localhost:5000`.
Set `FRONTEND_URL` to the deployed frontend origin if frontend and backend are hosted separately.

## Features

- Common customer/admin login and JWT role authorization
- The public registration page is removed; customer accounts can be provisioned through the customer-only registration API
- Dynamic products and category filters
- Persistent MySQL shopping cart with original `DATETIME` timestamps
- Checkout, COD and order confirmation
- Customer orders, cancellation and profile management
- Admin products, categories, inventory, customers, contacts, orders and sales
- Responsive Bootstrap interface

## API

The backend runs on `http://localhost:5000/api`. Authentication, catalog, cart, order, admin and contact routes are defined in `backend/routes`.

Upload files are stored in `backend/uploads`. For production, replace local uploads with secure object storage.
