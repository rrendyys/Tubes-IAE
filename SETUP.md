# 🌸 Tubes IAE - Parfume Store Integration

Integrasi lengkap antara React Frontend dengan Node.js Backend Server tunggal (Unified Server) untuk aplikasi toko parfum.

## 📋 Struktur Backend Service

Aplikasi sekarang menggunakan arsitektur server terpadu (**Unified Server**) yang menyatukan semua layanan backend di port **5000**:

| Service / Modul          | Port | Fungsi                                        | Database    |
| ------------------------ | ---- | --------------------------------------------- | ----------- |
| **Unified Backend Server**| 5000 | Gabungan Auth, Product, Cart, & Notification  | MySQL (IAE) |

Layanan terintegrasi ini mengeliminasi kebutuhan menjalankan 4 terminal terpisah dan memudahkan pengelolaan serta deployment lokal.

## 🚀 Cara Menjalankan

### 1. Setup Database

Pastikan MySQL (XAMPP) Anda berjalan, lalu import file database:

```bash
# Cara 1: Via phpMyAdmin
# Buka http://localhost/phpmyadmin → Tab "Import" → Pilih file database_setup.sql → Klik "Go"

# Cara 2: Via MySQL CLI
mysql -u root < database_setup.sql
```

### 1b. Buat file `.env`

Buat file bernama `.env` di root folder (`C:\xampp\htdocs\IAE\.env`) dengan isi:

```env
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=IAE
JWT_SECRET=adadeh_secretkey
```

### 2. Setup Backend Server

Anda hanya perlu membuka **1 terminal** di root directory (`C:\xampp\htdocs\IAE`) dan menjalankan perintah berikut:

```bash
# Install dependencies (jika baru pertama kali)
npm install

# Jalankan server utama
node server.js
# Running on http://localhost:5000
```

*Atau* Anda dapat mengeklik file `start_services.bat` di root directory untuk menyalakan backend secara otomatis.

### 3. Setup Frontend

Buka terminal baru di direktori frontend (`C:\xampp\htdocs\IAE\parfume-frontend`):

```bash
cd parfume-frontend

# Install dependencies (jika belum)
npm install

# Jalankan server development React
npm start
# Running on http://localhost:3000
```

---

## 🔐 Konfigurasi API Endpoints

File: `parfume-frontend/src/api/axiosConfig.js`

Semua API endpoints telah dikonfigurasi untuk terhubung ke Unified Server di port **5000**:

- **Auth API**: `http://localhost:5000`
- **Product API**: `http://localhost:5000`
- **Cart API**: `http://localhost:5000`
- **Notification API**: `http://localhost:5000`

Axios instances otomatis menyertakan JWT token ke header request jika user sudah berhasil login.

---

## 🔑 Environment Variables (Backend)

File: `.env` (di root folder)

```env
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=IAE
JWT_SECRET=adadeh_secretkey
```

Backend Server akan menggunakan nilai port dari file `.env` ini (default ke 5000 jika tidak dispesifikasikan).

---

## 🛠️ Fitur Utama (Unified Server)

1. **Authentication**: Registrasi user baru, login dengan JWT token, verifikasi token, reset/forgot password.
2. **Product Management**: Browse semua produk, pencarian produk, filter berdasarkan brand/kategori/harga, upload gambar produk (disimpan di `./uploads`), sistem review produk.
3. **Shopping Cart**: Kelola item keranjang belanja, proses checkout, dan integrasi pembayaran menggunakan Midtrans Payment Gateway.
4. **Notifications**: Broadcast notifikasi admin ke user secara real-time menggunakan **Socket.IO** (Client terhubung ke port 5000).

---

## ⚠️ Troubleshooting

### Backend tidak bisa connect ke Database
- Pastikan MySQL running di port yang ditentukan di `.env` (biasanya `3306`).
- Pastikan nama database `IAE` sudah dibuat dan user `root` memiliki akses tanpa password.

### Frontend tidak bisa connect ke Backend
- Pastikan Unified Server (`node server.js`) berjalan tanpa error di port 5000.
- Check browser developer console (F12) untuk melihat apakah ada error CORS.

### Gambar produk tidak muncul
- Folder gambar static kini berada di `./uploads` di root directory. Pastikan berkas gambar parfum ada di sana.
