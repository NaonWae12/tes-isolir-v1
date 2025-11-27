# Sistem Isolir MikroTik

Sistem manajemen isolasi device untuk router MikroTik dengan web interface yang modern dan mudah digunakan.

## 🎯 Fitur

- ✅ Manajemen device (tambah, lihat, isolir/unisolir)
- ✅ Konfigurasi multiple router MikroTik
- ✅ History isolasi device
- ✅ Web interface yang modern dan responsif
- ✅ Integrasi langsung dengan MikroTik RouterOS API
- ✅ Real-time status device
- ✅ Support multiple router secara bersamaan

## 🛠️ Tech Stack

### Backend
- **Node.js** + **Express** + **TypeScript**
- **Prisma ORM** + **MySQL**
- **RouterOS API** untuk integrasi MikroTik

### Frontend
- **Next.js 14** (App Router)
- **React** + **TypeScript**
- **Tailwind CSS**

## 📁 Struktur Project

```
lab_isolir/
├── backend/              # Backend API Server
│   ├── src/
│   │   ├── routes/       # API routes
│   │   ├── lib/          # Utilities (Prisma, MikroTik client)
│   │   └── server.ts     # Express server
│   ├── prisma/           # Database schema
│   └── package.json
│
├── app/                  # Next.js App Router
│   ├── api/              # (tidak digunakan, semua API di backend)
│   ├── components/       # React components
│   └── page.tsx          # Home page
│
├── lib/                  # Frontend utilities
│   └── api.ts            # Axios instance untuk call backend
│
└── package.json          # Frontend dependencies
```

## 🚀 Quick Start

### 1. Setup Database MySQL

```sql
CREATE DATABASE isolir_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Setup Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env dengan kredensial MySQL Anda
npm run db:generate
npm run db:migrate
npm run dev
```

Backend akan running di **http://localhost:3001**

### 3. Setup Frontend

```bash
# Di root project
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:3001/api" > .env.local
npm run dev
```

Frontend akan running di **http://localhost:3000**

### 4. Setup MikroTik Router

1. Login ke Winbox/WebFig
2. Buka **IP** → **Services**
3. Enable **API** service (port 8728)
4. Buat user untuk API (optional)

### 5. Konfigurasi Router di Web

1. Buka http://localhost:3000
2. Tab "Router Config" → Tambah Router
3. Test koneksi sebelum save

## 📖 Dokumentasi Lengkap

Lihat **[SETUP.md](./SETUP.md)** untuk panduan setup lengkap step-by-step.

## 🔌 API Endpoints

### Routers
- `GET /api/routers` - Get all routers
- `POST /api/routers` - Create router
- `GET /api/routers/:id` - Get router by ID
- `PATCH /api/routers/:id` - Update router
- `DELETE /api/routers/:id` - Delete router
- `POST /api/routers/test` - Test connection
- `GET /api/routers/:id/devices` - Get active devices from router

### Devices
- `GET /api/devices` - Get all devices
- `POST /api/devices` - Create device
- `GET /api/devices/:id` - Get device by ID
- `PATCH /api/devices/:id` - Update device
- `DELETE /api/devices/:id` - Delete device

### Isolations
- `POST /api/isolations/isolate` - Isolate device
- `POST /api/isolations/unisolate` - Unisolate device
- `GET /api/isolations/history` - Get isolation history
- `GET /api/isolations/active` - Get active isolations

## 🔒 Security Notes

- Jangan commit file `.env` ke git
- Gunakan user khusus untuk MikroTik API, jangan pakai admin
- Pastikan RouterOS API hanya accessible dari network yang aman
- Gunakan HTTPS di production

## 📝 Environment Variables

### Backend (`backend/.env`)
```env
PORT=3001
DATABASE_URL="mysql://user:password@localhost:3306/isolir_db"
FRONTEND_URL=http://localhost:3000
```

### Frontend (`.env.local`)
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

## 🐛 Troubleshooting

Lihat section **Troubleshooting** di [SETUP.md](./SETUP.md)

## 📄 License

MIT

---

**Dibuat dengan ❤️ untuk manajemen isolasi MikroTik**
