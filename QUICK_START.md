# 🚀 Quick Start Guide

Panduan cepat untuk menjalankan sistem isolir MikroTik.

## Prerequisites Checklist

- [ ] Node.js v18+ terinstall
- [ ] MySQL terinstall dan running
- [ ] MikroTik router dengan RouterOS API enabled

---

## ⚡ Setup Cepat (5 Menit)

### 1️⃣ Database MySQL

```sql
CREATE DATABASE isolir_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2️⃣ Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env - isi DATABASE_URL dengan kredensial MySQL Anda
npm run db:generate
npm run db:migrate
npm run dev
```

✅ Backend running di **http://localhost:3001**

### 3️⃣ Frontend

```bash
# Di terminal baru, dari root project
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:3001/api" > .env.local
npm run dev
```

✅ Frontend running di **http://localhost:3000**

### 4️⃣ MikroTik Router

**Manual setup di router:**
1. Login Winbox/WebFig
2. **IP** → **Services** → Enable **API** (port 8728)
3. (Optional) Buat user khusus untuk API

### 5️⃣ Konfigurasi Router di Web

1. Buka http://localhost:3000
2. Tab **"Router Config"** → **"Tambah Router"**
3. Isi:
   - Host: IP router (contoh: `192.168.88.1`)
   - Username: `admin` (atau user API)
   - Password: password user
   - Port: `8728`
4. **Test Koneksi** → **Simpan**

---

## ✅ Test Sistem

1. **Tambah Device:**
   - Tab "Devices" → "Tambah Device"
   - Isi MAC address device
   - Simpan

2. **Isolir Device:**
   - Klik tombol **"Isolir"** pada device
   - Status berubah jadi "Terisolir"

3. **Unisolir Device:**
   - Klik tombol **"Unisolir"**
   - Status kembali jadi "Aktif"

---

## 🐛 Troubleshooting Cepat

| Masalah | Solusi |
|---------|--------|
| Backend error database | Cek `DATABASE_URL` di `backend/.env` |
| Backend error MikroTik | Pastikan RouterOS API enabled, cek IP/username/password |
| Frontend tidak connect | Cek `NEXT_PUBLIC_API_URL` di `.env.local` |
| Port sudah digunakan | Ganti `PORT` di `backend/.env` |

---

## 📖 Dokumentasi Lengkap

Lihat **[SETUP.md](./SETUP.md)** untuk panduan detail.

---

**Selamat! Sistem siap digunakan! 🎉**

