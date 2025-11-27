# 🔄 Restart Backend Server

Backend server perlu di-restart agar membaca file `.env` yang baru.

## Cara Restart:

1. **Stop backend server yang sedang running:**
   - Tekan `Ctrl+C` di terminal backend
   - Atau tutup terminal yang menjalankan backend

2. **Start backend lagi:**
```bash
cd backend
npm run dev
```

## Verifikasi:

Setelah restart, backend harus bisa connect ke database. Cek:
- Tidak ada error "Environment variable not found: DATABASE_URL"
- Backend running di http://localhost:3001
- Test: http://localhost:3001/api/health

## Jika masih error:

1. Pastikan file `backend/.env` ada dan isinya:
```
DATABASE_URL=mysql://root@localhost:3306/db_tes_isolir?schema=public
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

2. Regenerate Prisma client:
```bash
cd backend
npm run db:generate
```

3. Restart backend lagi

