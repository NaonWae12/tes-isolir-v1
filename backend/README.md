# Backend API - Sistem Isolir MikroTik

Backend server untuk sistem isolir MikroTik menggunakan Node.js + Express + TypeScript.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Setup environment:
```bash
cp .env.example .env
# Edit .env dengan kredensial MySQL dan konfigurasi lainnya
```

3. Setup database:
```bash
npm run db:generate
npm run db:migrate
```

4. Run development server:
```bash
npm run dev
```

Server akan running di `http://localhost:3001`

## API Endpoints

### Health Check
- `GET /api/health` - Check API status

### Routers
- `GET /api/routers` - Get all routers
- `POST /api/routers` - Create router
- `GET /api/routers/:id` - Get router by ID
- `PATCH /api/routers/:id` - Update router
- `DELETE /api/routers/:id` - Delete router
- `POST /api/routers/test` - Test connection with custom config
- `POST /api/routers/:id/test` - Test connection for existing router
- `GET /api/routers/:id/devices` - Get active devices from router (DHCP leases)

### Devices
- `GET /api/devices` - Get all devices with isolation status
- `POST /api/devices` - Create device
- `GET /api/devices/:id` - Get device by ID
- `PATCH /api/devices/:id` - Update device
- `DELETE /api/devices/:id` - Delete device

### Isolations
- `POST /api/isolations/isolate` - Isolate device
- `POST /api/isolations/unisolate` - Unisolate device
- `GET /api/isolations/history` - Get isolation history
- `GET /api/isolations/active` - Get active isolations

## Environment Variables

```env
PORT=3001
NODE_ENV=development
DATABASE_URL="mysql://user:password@localhost:3306/isolir_db"
FRONTEND_URL=http://localhost:3000
```

## MikroTik Integration

Backend menggunakan `routeros-api` library untuk koneksi ke MikroTik RouterOS API.

Pastikan:
- RouterOS API sudah enabled di router (port 8728)
- User memiliki permission untuk mengakses API
- Firewall tidak block port 8728

