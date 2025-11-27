# ✅ Checklist: Verifikasi Redirect Berfungsi

## 📋 Pre-requisites (Harus Dicek Dulu)

### 1. ✅ Backend Server Running
```bash
# Cek apakah backend server running
# Harus ada log:
🚀 Backend server running on http://localhost:3001
🌐 Backend server IP: http://192.168.5.252:3001
```

**Status:** ⬜ Belum dicek / ✅ Sudah dicek

---

### 2. ✅ Error Page URL Bisa Diakses dari Router

**Test dari Winbox Terminal:**
```bash
/tool fetch url="http://192.168.5.252:3001/public/isolir-error-page.html"
```

**Expected:** File HTML ter-download atau muncul response 200 OK

**Status:** ⬜ Belum dicek / ✅ Bisa diakses / ❌ Tidak bisa diakses

**Jika tidak bisa diakses:**
- Pastikan backend server running
- Pastikan IP address benar (bukan localhost)
- Pastikan router bisa reach IP backend server
- Cek firewall Windows (allow port 3001)

---

### 3. ✅ Environment Variable (Optional)

**File:** `backend/.env`

```env
ISOLIR_ERROR_PAGE_URL=http://192.168.5.252:3001/public/isolir-error-page.html
```

**Status:** ⬜ Belum di-set / ✅ Sudah di-set

**Note:** Jika tidak di-set, akan pakai default dari backend server IP

---

## 🧪 Testing Redirect

### Test 1: Isolir User yang Sudah Login ✅

**Steps:**
1. User login hotspot (pastikan user aktif dan online)
2. Catat IP address user (dari Winbox → IP → Hotspot → Active)
3. Admin isolir user dari dashboard
4. User coba akses website (google.com, facebook.com, dll)

**Expected:**
- ✅ User di-kick dari session
- ✅ User di-disable
- ✅ NAT redirect rules dibuat untuk IP user
- ✅ Walled Garden ditambahkan untuk error page host
- ✅ User redirect ke error page saat akses website

**Status:** ⬜ Belum test / ✅ Berhasil / ❌ Gagal

**Jika gagal, cek:**
- Apakah NAT redirect rules sudah dibuat? (Winbox → IP → Firewall → NAT)
- Apakah Walled Garden sudah dibuat? (Winbox → IP → Hotspot → Walled Garden)
- Apakah error page URL bisa diakses dari router?

---

### Test 2: Unisolir User ✅

**Steps:**
1. User terisolir
2. Admin unisolir user dari dashboard
3. User coba login hotspot

**Expected:**
- ✅ User di-enable
- ✅ Semua IP binding dihapus
- ✅ Semua NAT redirect rules dihapus
- ✅ User bisa login hotspot kembali

**Status:** ⬜ Belum test / ✅ Berhasil / ❌ Gagal

**Jika gagal, cek:**
- Apakah IP binding masih ada? (Winbox → IP → Hotspot → IP Binding)
- Apakah NAT redirect rules masih ada? (Winbox → IP → Firewall → NAT)
- Hapus manual jika masih ada

---

### Test 3: Isolir User yang Belum Login ⚠️

**Steps:**
1. User belum login hotspot
2. Admin isolir user dari dashboard
3. User coba login hotspot

**Expected:**
- ✅ User di-disable
- ❌ User gagal login (user disabled)
- ⚠️ Redirect tidak terjadi (karena belum ada IP)

**Status:** ⬜ Belum test / ✅ Sesuai expected / ❌ Tidak sesuai

**Note:** Ini normal - redirect hanya bekerja untuk user yang sudah login (punya IP)

---

## 🔍 Verifikasi Manual di Winbox

### 1. Cek NAT Redirect Rules

**Path:** `IP` → `Firewall` → `NAT`

**Cari rules dengan:**
- Comment: `ISOLIR_HOTSPOT_REDIRECT`
- Chain: `dstnat`
- Protocol: `tcp`
- Dst. Port: `80` atau `443`
- Action: `redirect`
- To Addresses: IP backend server (192.168.5.252)
- To Ports: `3001`

**Status:** ⬜ Belum dicek / ✅ Ada rules / ❌ Tidak ada rules

---

### 2. Cek Walled Garden

**Path:** `IP` → `Hotspot` → `Walled Garden`

**Cari entry dengan:**
- Dst. Host: `192.168.5.252` (atau hostname error page)
- Action: `allow`
- Comment: `ISOLIR_ERROR_PAGE`

**Status:** ⬜ Belum dicek / ✅ Ada entry / ❌ Tidak ada entry

---

### 3. Cek IP Binding (jika ada)

**Path:** `IP` → `Hotspot` → `IP Binding`

**Cari binding dengan:**
- Comment: `ISOLIR_HOTSPOT_REDIRECT`
- Type: `redirect` (jika ada)

**Status:** ⬜ Belum dicek / ✅ Ada binding / ❌ Tidak ada binding

**Note:** IP binding mungkin tidak ada jika kita pakai NAT redirect saja

---

## 🐛 Troubleshooting

### Problem: Redirect tidak terjadi

**Checklist:**
1. ⬜ Error page URL bisa diakses dari router?
2. ⬜ NAT redirect rules sudah dibuat?
3. ⬜ Walled Garden sudah dibuat?
4. ⬜ User sudah login (punya IP)?
5. ⬜ IP user sesuai dengan NAT redirect rules?

**Solusi:**
- Pastikan semua checklist di atas ✅
- Cek log backend server saat isolir user
- Test manual dari Winbox terminal

---

### Problem: User tidak bisa login setelah unisolir

**Checklist:**
1. ⬜ User sudah di-enable?
2. ⬜ IP binding sudah dihapus?
3. ⬜ NAT redirect rules sudah dihapus?

**Solusi:**
- Unisolir user lagi dari dashboard
- Atau hapus manual IP binding dan NAT rules di Winbox

---

## 📝 Summary

**Status Redirect:** ⬜ Belum test / ✅ Berfungsi / ❌ Tidak berfungsi

**Masalah yang ditemukan:**
- [ ] ...
- [ ] ...

**Next Steps:**
- [ ] Test semua scenario di atas
- [ ] Verifikasi manual di Winbox
- [ ] Fix masalah yang ditemukan

---

**Last Updated:** [Tanggal test terakhir]





