# Setup Guide - Sistem Isolir MikroTik

## 📋 Prerequisites

Sebelum mulai, pastikan sudah terinstall:
- **Node.js** (v18 atau lebih baru)
- **MySQL** (v8.0 atau lebih baru)
- **MikroTik Router** dengan RouterOS API enabled

---

## 🚀 Step-by-Step Setup

### STEP 1: Setup Database MySQL

1. **Buat database MySQL:**
```sql
CREATE DATABASE isolir_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. **Buat user untuk database (optional, bisa pakai root):**
```sql
CREATE USER 'isolir_user'@'localhost' IDENTIFIED BY 'password_anda';
GRANT ALL PRIVILEGES ON isolir_db.* TO 'isolir_user'@'localhost';
FLUSH PRIVILEGES;
```

---

### STEP 2: Setup Backend

1. **Masuk ke folder backend:**
```bash
cd backend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Buat file `.env` di folder `backend/`:**
```env
# Server
PORT=3001
NODE_ENV=development

# Database MySQL
DATABASE_URL="mysql://isolir_user:password_anda@localhost:3306/isolir_db?schema=public"

# CORS
FRONTEND_URL=http://localhost:3000
```

**⚠️ PENTING:** Ganti `isolir_user` dan `password_anda` dengan kredensial MySQL Anda!

4. **Generate Prisma Client:**
```bash
npm run db:generate
```

5. **Run database migration:**
```bash
npm run db:migrate
```

6. **Jalankan backend server:**
```bash
npm run dev
```

Backend akan running di **http://localhost:3001**

**✅ Test backend:** Buka browser dan akses `http://localhost:3001/api/health`
Harus muncul: `{"status":"ok","message":"Isolir API is running"}`

---

### STEP 3: Setup Frontend

1. **Buka terminal baru, kembali ke root project:**
```bash
cd ..
```

2. **Install dependencies:**
```bash
npm install
```

3. **Buat file `.env.local` di root project:**
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

4. **Jalankan frontend:**
```bash
npm run dev
```

Frontend akan running di **http://localhost:3000**

---

### STEP 4: Setup MikroTik Router

**⚠️ PENTING:** Setup ini harus dilakukan di router MikroTik Anda!

1. **Login ke Winbox atau WebFig**

2. **Aktifkan RouterOS API:**
   - Buka menu **IP** → **Services**
   - Cari service **API**
   - Klik **Enable** (pastikan status jadi enabled)
   - Port default: **8728** (TCP)

3. **Buat user untuk API (optional, bisa pakai admin):**
   - Buka menu **System** → **Users**
   - Klik **+** untuk add user baru
   - Isi:
     - Name: `api_user` (atau nama lain)
     - Password: `password_aman`
     - Group: `full` (atau buat group khusus dengan permission API)
   - Klik **OK**

4. **Test koneksi dari komputer Anda:**
   - Buka terminal/command prompt
   - Test dengan telnet (optional):
   ```bash
   telnet <IP_ROUTER> 8728
   ```
   - Jika bisa connect, berarti API sudah aktif

5. **Firewall (jika perlu):**
   - Pastikan firewall tidak block port 8728
   - Jika perlu, tambahkan rule:
     - Chain: `input`
     - Protocol: `tcp`
     - Dst Port: `8728`
     - Action: `accept`

---

### STEP 5: Konfigurasi Router di Web Interface

1. **Buka browser:** http://localhost:3000

2. **Klik tab "Router Config"**

3. **Klik "Tambah Router"**

4. **Isi form:**
   - **Nama Router:** Nama untuk identifikasi (contoh: "Router Utama")
   - **Host/IP Address:** IP router MikroTik (contoh: `192.168.88.1`)
   - **Username:** Username untuk API (contoh: `admin` atau `api_user`)
   - **Password:** Password user tersebut
   - **Port:** `8728` (default)

5. **Klik "Test Koneksi"** - Pastikan berhasil sebelum save!

6. **Klik "Simpan"**

---

### STEP 6: Tambah Device

1. **Klik tab "Devices"**

2. **Klik "Tambah Device"**

3. **Isi form:**
   - **Nama Device:** Nama device (contoh: "Laptop User 1")
   - **MAC Address:** MAC address device (format: `00:11:22:33:44:55`)
   - **IP Address:** (optional) IP address device
   - **Deskripsi:** (optional) Keterangan tambahan

4. **Klik "Simpan"**

---

### STEP 7: Test Isolir Device

1. **Di tab "Devices", klik tombol "Isolir"** pada device yang ingin diisolir

2. **Device akan diisolir di semua router aktif**

3. **Status akan berubah menjadi "Terisolir"**

4. **Untuk unisolir, klik tombol "Unisolir"**

---

## 🔧 Troubleshooting

### Backend tidak bisa connect ke database
- ✅ Pastikan MySQL service running
- ✅ Cek `DATABASE_URL` di `backend/.env`
- ✅ Pastikan database sudah dibuat
- ✅ Test koneksi manual:
  ```bash
  mysql -u isolir_user -p isolir_db
  ```

### Backend tidak bisa connect ke MikroTik
- ✅ Pastikan RouterOS API sudah enabled
- ✅ Cek IP address, username, dan password
- ✅ Pastikan port 8728 tidak di-block firewall
- ✅ Test dari Winbox dulu, pastikan bisa login
- ✅ Cek log di terminal backend untuk error detail

### Frontend tidak bisa connect ke backend
- ✅ Pastikan backend running di port 3001
- ✅ Cek `NEXT_PUBLIC_API_URL` di `.env.local`
- ✅ Buka browser console (F12) untuk lihat error
- ✅ Test backend langsung: http://localhost:3001/api/health

### Error Prisma
```bash
cd backend
npm run db:generate
npm run db:migrate
```

### Port sudah digunakan
- Backend: Ganti `PORT` di `backend/.env`
- Frontend: Ganti port dengan `npm run dev -- -p 3002`

---

## 📝 Catatan Penting

1. **Security:**
   - Jangan commit file `.env` ke git
   - Gunakan user khusus untuk API, jangan pakai admin
   - Pastikan RouterOS API hanya accessible dari network yang aman

2. **Firewall Rules:**
   - Sistem akan membuat firewall rules otomatis saat isolir device
   - Rules akan dibuat di chain `input` dan `forward`
   - Rules akan dihapus otomatis saat unisolir

3. **Multiple Routers:**
   - Sistem mendukung multiple router
   - Device akan diisolir di semua router yang enabled
   - Bisa pilih router spesifik saat isolir (via API)

4. **MAC Address Format:**
   - Format: `00:11:22:33:44:55` atau `00-11-22-33-44-55`
   - Sistem akan normalize otomatis

---

## 🎯 Next Steps

Setelah setup selesai:
1. ✅ Test isolir/unisolir device
2. ✅ Cek history isolasi
3. ✅ Tambahkan router tambahan jika perlu
4. ✅ Monitor log backend untuk troubleshooting

---

## 📞 Support

Jika ada masalah, cek:
- Log backend di terminal
- Browser console (F12)
- Database connection
- MikroTik API status

Selamat mencoba! 🚀
