# 🚀 Cara Menjalankan Server

## ⚠️ PENTING: Setup Environment Dulu!

Sebelum menjalankan server, pastikan:

### 1. Buat file `backend/.env`:
```env
PORT=3001
NODE_ENV=development
DATABASE_URL="mysql://root:password@localhost:3306/isolir_db?schema=public"
FRONTEND_URL=http://localhost:3000
```
**Ganti `root:password` dengan kredensial MySQL Anda!**

### 2. Buat database MySQL:
```sql
CREATE DATABASE isolir_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Buat file `.env.local` di root:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

---

## 🎯 Menjalankan Server

### Terminal 1 - Backend:
```bash
cd backend
npm run db:migrate    # Hanya pertama kali atau setelah update schema
npm run dev
```

Backend akan running di **http://localhost:3001**

### Terminal 2 - Frontend:
```bash
# Di root project
npm run dev
```

Frontend akan running di **http://localhost:3000**

---

## ✅ Test Koneksi

1. **Backend:** Buka http://localhost:3001/api/health
   - Harus muncul: `{"status":"ok","message":"Isolir API is running"}`

2. **Frontend:** Buka http://localhost:3000
   - Harus muncul halaman web interface

---

## 🐛 Troubleshooting

**Error database connection:**
- Pastikan MySQL running
- Cek `DATABASE_URL` di `backend/.env`
- Pastikan database sudah dibuat

**Error Prisma:**
```bash
cd backend
npm run db:generate
npm run db:migrate
```

**Port sudah digunakan:**
- Backend: Ganti `PORT` di `backend/.env`
- Frontend: `npm run dev -- -p 3002`

