# 🚀 Setup Redirect untuk Hotspot (Tanpa Winbox!)

## ✅ Fitur
- ✅ **Setup tanpa Winbox** - Semua via dashboard
- ✅ **User dapat informasi intuitif** - Error page custom yang jelas
- ✅ **Kompatibel semua versi RouterOS** - Pakai Hotspot IP binding (standard feature)

---

## 🎯 Cara Kerja

### Untuk Hotspot User:
1. **Disable user** → User tidak bisa login hotspot
2. **IP Binding (type=blocked)** → Jika user sudah login, redirect ke error page
3. **Error page dari backend** → User melihat informasi isolir yang jelas

### Flow:
```
User Terisolir → Coba Akses Internet
                ↓
        Hotspot IP Binding (type=blocked)
                ↓
        Redirect ke Error Page (Backend Server)
                ↓
    User Melihat Informasi Isolir
```

---

## 📋 Setup (5 Menit!)

### Step 1: Pastikan Error Page Ada

Error page sudah ada di: `backend/public/isolir-error-page.html`

**Test akses error page:**
```bash
# Buka browser:
http://localhost:3001/public/isolir-error-page.html
```

Harus muncul halaman error yang bagus! ✅

---

### Step 2: Set Environment Variable (Optional)

Edit `backend/.env`, tambahkan:

```env
# Error page URL (default: dari backend server)
ISOLIR_ERROR_PAGE_URL=http://localhost:3001/public/isolir-error-page.html

# Atau pakai external server (untuk production):
# ISOLIR_ERROR_PAGE_URL=https://your-domain.com/isolir-error.html
```

**Note:** Jika tidak di-set, akan pakai default dari backend server.

---

### Step 3: Restart Backend

```powershell
# Stop backend (Ctrl+C)
# Start lagi:
cd backend
npm run dev
```

**Cek log:**
```
🔗 Isolir Error Page URL: http://localhost:3001/public/isolir-error-page.html
```

---

### Step 4: Test Isolir Hotspot User

1. **Buka dashboard** → Tab **"Isolir Hotspot"**
2. **Pilih router** → Auto-load list users
3. **Klik "Isolir"** pada user yang ingin diisolir
4. **Isi reason** (optional) → Klik "Isolir"

**Yang terjadi:**
- ✅ User di-disable (tidak bisa login)
- ✅ Jika user sedang online → Di-kick
- ✅ IP binding ditambahkan (redirect ke error page)

---

### Step 5: Test dari Device

**Test 1: User yang sudah login sebelum diisolir**
1. User sedang login hotspot
2. Admin isolir user
3. User coba akses website (google.com, etc)
4. **Expected:** Redirect ke error page dengan info isolir ✅

**Test 2: User yang belum login**
1. User belum login hotspot
2. Admin isolir user
3. User coba login hotspot
4. **Expected:** Login gagal (user disabled) ✅

---

## 🎨 Error Page Features

Error page sudah include:
- ⚠️ **Icon warning** yang jelas
- 📋 **Informasi isolir** yang intuitif
- 📱 **Mobile-friendly** (responsive)
- 🎨 **Design modern** (gradient background)
- ℹ️ **Kontak admin** untuk bantuan

**Customize error page:**
Edit file: `backend/public/isolir-error-page.html`

---

## 🔧 Advanced Configuration

### Pakai External Server (Production)

Untuk production, **jangan pakai localhost**! Host error page di:

**Opsi 1: GitHub Pages (Gratis)**
```env
ISOLIR_ERROR_PAGE_URL=https://username.github.io/isolir/error-page.html
```

**Opsi 2: Cloudflare Pages (Gratis + CDN)**
```env
ISOLIR_ERROR_PAGE_URL=https://isolir.pages.dev/error-page.html
```

**Opsi 3: VPS/Server**
```env
ISOLIR_ERROR_PAGE_URL=https://your-domain.com/isolir-error.html
```

**Keuntungan:**
- ✅ Centralized updates (edit sekali, semua router pakai)
- ✅ Tidak perlu upload ke tiap router
- ✅ Bisa pakai HTTPS (secure)

---

## 🐛 Troubleshooting

### Error: "Error page tidak muncul"

**Cek 1: Backend server running?**
```bash
# Test akses error page:
curl http://localhost:3001/public/isolir-error-page.html
```

**Cek 2: IP binding sudah dibuat?**
- Buka Winbox → `IP` → `Hotspot` → `IP Binding`
- Cari binding dengan comment `ISOLIR_HOTSPOT_BINDING`
- Pastikan `type=blocked` dan `to-address` sesuai

**Cek 3: User sudah di-disable?**
- Buka Winbox → `IP` → `Hotspot` → `Users`
- Cek user, pastikan `disabled=yes`

---

### Error: "User masih bisa akses internet"

**Solusi:**
1. Pastikan user sudah di-disable
2. Pastikan IP binding sudah dibuat
3. Kick user dari session aktif:
   - Winbox → `IP` → `Hotspot` → `Active`
   - Remove session user tersebut

---

### Error: "IP binding tidak redirect"

**Cek:**
- Pastikan `type=blocked` (bukan `bypassed`)
- Pastikan `to-address` dan `to-port` benar
- Test akses error page URL dari router (ping/curl)

---

## 📝 Perbedaan dengan PPPoE

| Aspek | Hotspot | PPPoE |
|-------|---------|-------|
| **Method** | IP Binding (type=blocked) | NAT Redirect (akan diimplementasikan) |
| **Target** | Username/Name | IP Address |
| **Setup** | Otomatis saat isolir user | Akan di-setup terpisah |
| **Kompatibilitas** | Semua versi RouterOS | Semua versi RouterOS |

---

## ✅ Success Criteria

1. ✅ User berhasil di-disable
2. ✅ IP binding berhasil dibuat
3. ✅ User yang terisolir melihat error page saat akses internet
4. ✅ Error page menampilkan informasi yang jelas
5. ✅ Setup bisa dilakukan tanpa Winbox

---

**Status:** ✅ Siap untuk testing!






