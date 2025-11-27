# 🚀 Implementasi Isolir via IP untuk PPPoE

## ✅ Yang Sudah Diimplementasikan

### 1. **Backend Methods** (`backend/src/lib/mikrotik.ts`)

#### `setupIsolirRules()`
- ✅ Buat address-list "isolir" (jika belum ada)
- ✅ Buat firewall filter rule untuk drop traffic dari address-list
- ✅ Buat NAT redirect rules untuk HTTP/HTTPS ke router IP
- ✅ Auto-detect router LAN IP dari interface bridge/lan

#### `isolateIp(ipAddress, comment)`
- ✅ Validasi IP format
- ✅ Cek apakah IP sudah terisolir
- ✅ Tambahkan IP ke address-list "isolir"
- ✅ Flush connection tracking untuk immediate effect

#### `unisolateIp(ipAddress)`
- ✅ Validasi IP format
- ✅ Hapus IP dari address-list "isolir"
- ✅ Flush connection tracking

#### `getIpStatus(ipAddress)`
- ✅ Cek apakah IP sedang di-isolir

### 2. **API Routes** (`backend/src/routes/isolation.routes.ts`)

#### `POST /api/isolations/setup/:routerId`
- Setup isolir rules (harus dipanggil sekali sebelum isolir pertama kali)

#### `POST /api/isolations/isolate-ip`
- Isolir device via IP
- Body: `{ routerId, ipAddress, reason?, deviceId? }`

#### `POST /api/isolations/unisolate-ip`
- Unisolir device via IP
- Body: `{ routerId, ipAddress, deviceId? }`

#### `GET /api/isolations/check-ip/:routerId/:ipAddress`
- Cek status isolir IP

### 3. **Error Page** (`backend/public/isolir-error-page.html`)
- ✅ HTML error page yang informatif
- ✅ Design modern & responsive
- ✅ Notifikasi jelas bahwa user sedang di-isolir

---

## 🔧 Cara Kerja

### Flow Isolir:
```
1. User klik "Isolir IP" di frontend
2. Backend call setupIsolirRules() (jika belum)
3. Backend call isolateIp() → IP ditambahkan ke address-list
4. Firewall rules otomatis block traffic dari IP tersebut
5. HTTP/HTTPS traffic di-redirect ke router IP (error page)
6. User buka browser → Lihat error page
```

### Firewall Rules:
1. **Address-list "isolir"**: Berisi IP yang di-isolir
2. **Filter rule**: Drop semua traffic dari address-list (kecuali HTTP/HTTPS)
3. **NAT redirect**: Redirect HTTP/HTTPS ke router IP untuk show error page

---

## 📋 Setup Steps

### 1. Setup Isolir Rules (Sekali)
```bash
POST /api/isolations/setup/:routerId
```

Ini akan:
- ✅ Buat address-list "isolir"
- ✅ Buat firewall filter rule
- ✅ Buat NAT redirect rules

### 2. Isolir IP
```bash
POST /api/isolations/isolate-ip
{
  "routerId": "router-id",
  "ipAddress": "192.168.1.100",
  "reason": "Tagihan belum dibayar",
  "deviceId": "device-id" // optional
}
```

### 3. Unisolir IP
```bash
POST /api/isolations/unisolate-ip
{
  "routerId": "router-id",
  "ipAddress": "192.168.1.100",
  "deviceId": "device-id" // optional
}
```

---

## ⚠️ Catatan Penting

### Error Page
Untuk error page muncul, ada 2 opsi:

**Opsi 1: Upload ke Router (Recommended)**
1. Upload `isolir-error-page.html` ke router via Winbox/FTP
2. Setup web server di router untuk serve file tersebut
3. NAT redirect akan redirect ke router IP

**Opsi 2: External Server**
1. Host error page di external server (GitHub Pages, Cloudflare Pages, dll)
2. Update NAT redirect untuk redirect ke external URL
3. Atau setup web proxy di router

### NAT Redirect
Saat ini NAT redirect ke router IP. Untuk production, bisa:
- Redirect ke external server yang host error page
- Atau setup web proxy di router

---

## 🎯 Next Steps

1. **Frontend Integration**
   - Tambah form untuk isolir via IP
   - Display list IP yang di-isolir
   - Button untuk unisolir

2. **Error Page Hosting**
   - Setup web server untuk serve error page
   - Atau upload ke router

3. **Testing**
   - Test isolir IP PPPoE client
   - Verify error page muncul
   - Test unisolir

---

## 📝 API Examples

### Setup Rules
```bash
curl -X POST http://localhost:3001/api/isolations/setup/router-id
```

### Isolir IP
```bash
curl -X POST http://localhost:3001/api/isolations/isolate-ip \
  -H "Content-Type: application/json" \
  -d '{
    "routerId": "router-id",
    "ipAddress": "192.168.1.100",
    "reason": "Tagihan belum dibayar"
  }'
```

### Check Status
```bash
curl http://localhost:3001/api/isolations/check-ip/router-id/192.168.1.100
```

### Unisolir IP
```bash
curl -X POST http://localhost:3001/api/isolations/unisolate-ip \
  -H "Content-Type: application/json" \
  -d '{
    "routerId": "router-id",
    "ipAddress": "192.168.1.100"
  }'
```

---

**Status:** ✅ Backend sudah siap! Tinggal integrasi frontend dan setup error page hosting.

