# 🌸 Tubes IAE - Parfume Store Integration

Integrasi lengkap antara React Frontend dengan Node.js Backend Services untuk aplikasi toko parfum.

## 📋 Struktur Backend Services

Aplikasi menggunakan microservices architecture dengan 4 backend services:

| Service                  | Port | Fungsi                                        | Database    |
| ------------------------ | ---- | --------------------------------------------- | ----------- |
| **Auth Service**         | 5001 | Registrasi, Login, Autentikasi Token JWT      | MySQL (IAE) |
| **Product Service**      | 5002 | Manajemen Produk, Pencarian, Filter           | MySQL (IAE) |
| **Cart Service**         | 5003 | Keranjang Belanja, Checkout, Midtrans Payment | MySQL (IAE) |
| **Notification Service** | 5004 | Notifikasi Broadcast, User Notifications      | MySQL (IAE) |

## 🚀 Cara Menjalankan

### 1. Setup Database

```bash
# MySQL sudah perlu berjalan di localhost:3305
# Database: IAE
# User: root
# Password: (kosong)
```

### 2. Setup Backend Services

Buka 4 terminal berbeda dan jalankan setiap service:

**Terminal 1 - Auth Service:**

```bash
cd C:\Users\pattan\Downloads\Tubes-IAE-main
node auth-service.js
# Running on http://localhost:5001
```

**Terminal 2 - Product Service:**

```bash
cd C:\Users\pattan\Downloads\Tubes-IAE-main\product-service
node product-service.js
# Running on http://localhost:5002
```

**Terminal 3 - Cart Service:**

```bash
cd C:\Users\pattan\Downloads\Tubes-IAE-main\cart-service
node cart-service.js
# Running on http://localhost:5003
```

**Terminal 4 - Notification Service:**

```bash
cd C:\Users\pattan\Downloads\Tubes-IAE-main\notification-service
node notification-service.js
# Running on http://localhost:5004
```

### 3. Setup Frontend

Buka terminal baru:

```bash
cd C:\Users\pattan\Downloads\Tubes-IAE-main\parfume-frontend

# Install dependencies (jika belum)
npm install

# Start React development server
npm start
# Running on http://localhost:3000
```

## 🔐 Konfigurasi API Endpoints

File: `src/api/axiosConfig.js`

Semua API endpoints sudah terkonfigurasi:

- **Auth API**: `http://localhost:5001`
- **Product API**: `http://localhost:5002`
- **Cart API**: `http://localhost:5003`
- **Notification API**: `http://localhost:5004`

Axios instances otomatis menambahkan JWT token ke header setiap request jika user sudah login.

## 📄 Pages & Routes

### Public Routes

- `/` - **Home** - Tampilan produk dengan filter pencarian
- `/login` - **Login** - Login dengan email & password
- `/register` - **Register** - Registrasi akun baru
- `/product/:id` - **Product Detail** - Detail produk & tambah ke keranjang

### Protected Routes (Perlu Login)

- `/cart` - **Keranjang Belanja** - View & manage keranjang
- `/checkout` - **Checkout** - Proses pemesanan & pembayaran
- `/notifications` - **Notifikasi** - Daftar notifikasi

## 🔑 Environment Variables (Backend)

File: `.env` (root folder)

```
PORT=5001                    # Untuk Auth Service
DB_HOST=127.0.0.1
DB_PORT=3305
DB_USER=root
DB_PASSWORD=
DB_NAME=IAE
JWT_SECRET=adadeh_secretkeynode
```

Setiap service menggunakan konfigurasi ini dari `.env` yang sama.

## 🛠️ Key Features

### 1. **Authentication (Auth Service)**

- Registrasi user baru
- Login dengan JWT token
- Protected routes
- Auto logout jika token expired

### 2. **Product Management (Product Service)**

- Browse semua produk
- Search by nama
- Filter by brand, kategori, harga
- View detail produk
- Image upload support

### 3. **Shopping Cart (Cart Service)**

- Add to cart
- Update quantity
- Remove items
- Checkout process
- Midtrans payment integration

### 4. **Notifications (Notification Service)**

- Broadcast notifications
- View user notifications
- Real-time updates

## 💡 Technology Stack

### Frontend

- **React 19.x** - UI Framework
- **React Router 7.x** - Client-side routing
- **Axios** - HTTP Client
- **CSS3** - Styling

### Backend

- **Node.js** - Runtime
- **Express.js** - Web Framework
- **MySQL** - Database
- **JWT** - Authentication
- **Bcryptjs** - Password hashing
- **Multer** - File upload
- **Midtrans** - Payment gateway

## 📝 API Integration Examples

### Login

```javascript
import { authAPI } from "../api/axiosConfig";

const response = await authAPI.post("/auth/login", {
  email: "user@example.com",
  password: "password123",
});

localStorage.setItem("token", response.data.token);
localStorage.setItem("user", JSON.stringify(response.data.user));
```

### Get Products

```javascript
import { productAPI } from "../api/axiosConfig";

const response = await productAPI.get("/products/search", {
  params: {
    brand: "Chanel",
    minPrice: 100000,
    maxPrice: 500000,
  },
});
```

### Add to Cart

```javascript
import { cartAPI } from "../api/axiosConfig";

await cartAPI.post("/cart/add", {
  produk_id: 1,
  jumlah: 2,
});
```

## 🎨 UI Components

1. **Navigation Bar** - Header dengan user info & logout
2. **Filter Section** - Search & filter produk
3. **Product Grid** - Display produk dalam grid
4. **Auth Forms** - Login & Register pages
5. **Cart Table** - Keranjang belanja
6. **Checkout Form** - Form pengiriman & pembayaran
7. **Notifications List** - Daftar notifikasi

## ⚠️ Troubleshooting

### Backend tidak bisa connect ke Database

- Pastikan MySQL running di `localhost:3305`
- Check database name: `IAE`
- Check user: `root` dengan password kosong

### Frontend tidak bisa connect ke Backend

- Pastikan semua backend services running
- Check port: 5001, 5002, 5003, 5004
- Check browser console untuk CORS errors

### Token Expired

- User akan otomatis di-redirect ke login page
- Refresh page untuk login kembali

## 📞 Support

Untuk bantuan lebih lanjut, check:

- Backend service logs
- Browser console (F12)
- Network tab untuk melihat API requests
