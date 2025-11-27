# 🚀 Implementasi Redirect yang Lebih Efektif untuk Hotspot

## ✅ Perubahan yang Dilakukan

### 1. **Walled Garden** 
- ✅ Error page URL ditambahkan ke Walled Garden
- ✅ User yang di-disable masih bisa akses error page
- ✅ Kompatibel dengan semua versi RouterOS

### 2. **IP Binding Redirect**
- ✅ Menggunakan `type=redirect` (bukan `type=blocked`)
- ✅ Redirect otomatis saat user coba akses internet
- ✅ Lebih efektif untuk hotspot daripada NAT redirect saja

### 3. **NAT Redirect (Fallback)**
- ✅ Tetap ada sebagai fallback
- ✅ Redirect HTTP (port 80) dan HTTPS (port 443)

### 4. **Fitur Upload File**
- ✅ Form upload di error page
- ✅ Support: Gambar, PDF, Dokumen (DOC, DOCX, XLS, XLSX)
- ✅ Maksimal 10MB per file
- ✅ API endpoint: `/api/upload/upload`

---

## 🎯 Cara Kerja

### Flow Redirect:
```
User Terisolir (Disabled)
        ↓
User Coba Akses Internet
        ↓
IP Binding (type=redirect) → Redirect ke Error Page
        ↓
Walled Garden → Allow akses ke Error Page URL
        ↓
User Melihat Error Page + Bisa Upload File
```

### Keuntungan:
1. **Walled Garden**: User yang di-disable masih bisa akses error page
2. **IP Binding Redirect**: Redirect otomatis, tidak perlu NAT rules yang kompleks
3. **NAT Redirect**: Fallback jika IP binding tidak bekerja
4. **Upload File**: User bisa upload bukti pembayaran/dokumen langsung dari error page

---

## 📋 Setup

### 1. Pastikan Error Page URL Bisa Diakses dari Router

**PENTING**: Error page URL harus bisa diakses dari router, bukan hanya dari localhost!

**Untuk Development:**
```env
# Gunakan IP address backend server, bukan localhost
ISOLIR_ERROR_PAGE_URL=http://192.168.1.100:3001/public/isolir-error-page.html
```

**Untuk Production:**
```env
# Gunakan domain/public IP
ISOLIR_ERROR_PAGE_URL=https://your-domain.com/isolir-error-page.html
```

### 2. Test Error Page

```bash
# Test dari browser (harus bisa akses)
http://localhost:3001/public/isolir-error-page.html

# Test dari router (via Winbox terminal)
/tool fetch url="http://192.168.1.100:3001/public/isolir-error-page.html"
```

### 3. Test Isolir Hotspot User

1. Buka dashboard → Tab "Isolir Hotspot"
2. Pilih router → Pilih user
3. Klik "Isolir"
4. **Yang terjadi:**
   - ✅ User di-disable
   - ✅ Walled Garden ditambahkan untuk error page URL
   - ✅ IP Binding redirect dibuat (jika user sedang online)
   - ✅ NAT redirect dibuat sebagai fallback

### 4. Test dari Device User

**Scenario 1: User sudah login sebelum diisolir**
1. User sedang login hotspot
2. Admin isolir user
3. User coba akses website (google.com, dll)
4. **Expected:** Redirect otomatis ke error page ✅
5. User bisa upload file dari error page ✅

**Scenario 2: User belum login**
1. User belum login hotspot
2. Admin isolir user
3. User coba login hotspot
4. **Expected:** Login gagal (user disabled) ✅
5. User coba akses website
6. **Expected:** Redirect ke error page (via IP binding saat user connect) ✅

---

## 🔧 API Endpoints

### Upload File
```http
POST /api/upload/upload
Content-Type: multipart/form-data

Body:
- file: File (required)
- username: string (optional)
- reason: string (optional)
```

**Response:**
```json
{
  "success": true,
  "message": "File berhasil diupload",
  "file": {
    "filename": "1234567890-username-document.pdf",
    "originalName": "document.pdf",
    "size": 1024000,
    "path": "/path/to/uploads/..."
  },
  "username": "user123",
  "reason": "Sudah bayar"
}
```

### List Uploaded Files (Admin)
```http
GET /api/upload/files
```

**Response:**
```json
{
  "files": [
    {
      "filename": "1234567890-username-document.pdf",
      "size": 1024000,
      "uploadedAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

---

## 📁 File Structure

```
backend/
├── src/
│   ├── routes/
│   │   └── upload.routes.ts      # Upload API
│   ├── lib/
│   │   └── mikrotik.ts           # Updated dengan Walled Garden + IP Binding
│   └── server.ts                 # Updated dengan upload routes
├── public/
│   └── isolir-error-page.html    # Error page dengan upload form
└── uploads/                       # Folder untuk uploaded files (auto-created)
```

---

## 🐛 Troubleshooting

### Redirect tidak bekerja

**Cek 1: Error page URL bisa diakses dari router?**
```bash
# Dari Winbox terminal:
/tool fetch url="http://YOUR_BACKEND_IP:3001/public/isolir-error-page.html"
```

**Cek 2: Walled Garden sudah dibuat?**
- Winbox → `IP` → `Hotspot` → `Walled Garden`
- Cari entry dengan `dst-host` = error page host
- Pastikan `action=allow`

**Cek 3: IP Binding sudah dibuat?**
- Winbox → `IP` → `Hotspot` → `IP Binding`
- Cari binding dengan comment `ISOLIR_HOTSPOT_REDIRECT`
- Pastikan `type=redirect` dan `to-address` benar

**Cek 4: NAT redirect sudah dibuat?**
- Winbox → `IP` → `Firewall` → `NAT`
- Cari rules dengan comment `ISOLIR_HOTSPOT_REDIRECT`
- Pastikan `action=redirect` dan `to-addresses` benar

### Upload file tidak bekerja

**Cek 1: Backend server running?**
```bash
curl http://localhost:3001/api/health
```

**Cek 2: Folder uploads ada?**
- Folder `backend/uploads/` harus ada
- Jika tidak, akan dibuat otomatis

**Cek 3: File size tidak melebihi 10MB**
- Maksimal 10MB per file
- Format: JPG, PNG, GIF, PDF, DOC, DOCX, XLS, XLSX

**Cek 4: CORS error?**
- Pastikan `FRONTEND_URL` di `.env` benar
- Atau error page di-host di domain yang sama dengan backend

---

## ✅ Success Criteria

1. ✅ User yang diisolir otomatis redirect ke error page saat akses internet
2. ✅ Error page bisa diakses meskipun user di-disable
3. ✅ User bisa upload file dari error page
4. ✅ File tersimpan di `backend/uploads/`
5. ✅ Admin bisa lihat list uploaded files via API

---

## 🎨 Error Page Features

- ⚠️ **Icon warning** yang jelas
- 📋 **Informasi isolir** yang intuitif
- 📤 **Form upload file** untuk bukti pembayaran/dokumen
- 📱 **Mobile-friendly** (responsive)
- 🎨 **Design modern** (gradient background)
- ✅ **Success/Error feedback** setelah upload

---

**Status:** ✅ Siap untuk testing!





