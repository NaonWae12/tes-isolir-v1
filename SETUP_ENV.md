# ⚙️ Setup Environment Files

## Backend Environment

Buat file `backend/.env` dengan isi berikut:

```env
# Server
PORT=3001
NODE_ENV=development

# Database MySQL
# GANTI dengan kredensial MySQL Anda!
DATABASE_URL="mysql://root:password@localhost:3306/isolir_db?schema=public"

# CORS
FRONTEND_URL=http://localhost:3000
```

**PENTING:** Ganti `root` dan `password` dengan kredensial MySQL Anda!

## Frontend Environment

Buat file `.env.local` di root project dengan isi:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

## Setup Database MySQL

Sebelum menjalankan migration, pastikan:

1. MySQL sudah running
2. Database sudah dibuat:
```sql
CREATE DATABASE isolir_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

3. Update `DATABASE_URL` di `backend/.env` dengan kredensial yang benar

## Setelah Setup Environment

1. **Backend:**
```bash
cd backend
npm run db:migrate
npm run dev
```

2. **Frontend:**
```bash
# Di root project
npm run dev
```

