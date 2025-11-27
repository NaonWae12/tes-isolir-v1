# 🔧 Perbaikan Redirect dan Unisolir

## ✅ Perubahan yang Dilakukan

### 1. **Perbaikan Cleanup saat Unisolir**
- ✅ Hapus **SEMUA** IP binding untuk IP user (tidak hanya yang punya comment)
- ✅ Hapus IP binding dengan `type=redirect` (kemungkinan dari isolir sebelumnya)
- ✅ Hapus semua NAT redirect rules
- ✅ Pastikan user bisa login kembali setelah unisolir

### 2. **Perbaikan Strategi Redirect**
- ✅ Hapus IP Binding `type=redirect` (tidak reliable untuk hotspot)
- ✅ Pakai **NAT redirect saja** (lebih reliable dan kompatibel)
- ✅ Setup Walled Garden untuk error page URL
- ✅ Redirect HTTP (port 80) dan HTTPS (port 443)

---

## 🎯 Cara Kerja

### Saat Isolir:
1. User di-disable
2. User yang sedang online di-kick
3. Walled Garden ditambahkan untuk error page URL
4. NAT redirect dibuat untuk IP user (jika user sedang online)

### Saat Unisolir:
1. User di-enable
2. **SEMUA** IP binding untuk IP user dihapus (termasuk yang tidak punya comment)
3. **SEMUA** NAT redirect rules dihapus
4. User bisa login kembali ✅

---

## ⚠️ Catatan Penting

### Redirect Hanya Bekerja untuk User yang Sudah Login

**Scenario 1: User sudah login sebelum diisolir**
- ✅ User di-disable
- ✅ User di-kick
- ✅ NAT redirect dibuat untuk IP user
- ✅ User coba akses internet → Redirect ke error page ✅

**Scenario 2: User belum login**
- ✅ User di-disable
- ❌ User coba login → **Gagal login** (user disabled)
- ❌ Redirect tidak terjadi (karena belum ada IP)

**Solusi untuk Scenario 2:**
- User akan melihat halaman login hotspot yang gagal
- Atau bisa setup hotspot profile dengan redirect URL (advanced)

---

## 🔧 Setup Error Page URL

**PENTING**: Error page URL harus bisa diakses dari router!

### Untuk Development:
```env
# Gunakan IP address backend server, BUKAN localhost!
ISOLIR_ERROR_PAGE_URL=http://192.168.1.100:3001/public/isolir-error-page.html
```

**Cara cek IP backend server:**
```bash
# Windows
ipconfig

# Linux/Mac
ifconfig
```

### Untuk Production:
```env
# Gunakan domain/public IP
ISOLIR_ERROR_PAGE_URL=https://your-domain.com/isolir-error-page.html
```

### Test Error Page dari Router:
```bash
# Dari Winbox terminal:
/tool fetch url="http://192.168.1.100:3001/public/isolir-error-page.html"
```

Jika berhasil, berarti error page bisa diakses dari router ✅

---

## 🐛 Troubleshooting

### Masalah: User tidak bisa login setelah unisolir

**Cek 1: IP Binding masih ada?**
- Winbox → `IP` → `Hotspot` → `IP Binding`
- Cari binding untuk IP user
- Hapus semua binding untuk IP tersebut

**Cek 2: NAT redirect masih ada?**
- Winbox → `IP` → `Firewall` → `NAT`
- Cari rules dengan comment `ISOLIR_HOTSPOT_REDIRECT`
- Hapus semua rules untuk IP user

**Cek 3: User sudah enabled?**
- Winbox → `IP` → `Hotspot` → `Users`
- Pastikan `disabled=no`

**Solusi:**
1. Unisolir user lagi dari dashboard
2. Atau manual hapus IP binding dan NAT rules di Winbox

---

### Masalah: Redirect tidak terjadi

**Cek 1: Error page URL bisa diakses dari router?**
```bash
# Dari Winbox terminal:
/tool fetch url="http://YOUR_BACKEND_IP:3001/public/isolir-error-page.html"
```

**Cek 2: NAT redirect sudah dibuat?**
- Winbox → `IP` → `Firewall` → `NAT`
- Cari rules dengan comment `ISOLIR_HOTSPOT_REDIRECT`
- Pastikan `src-address` = IP user
- Pastikan `action=redirect`
- Pastikan `to-addresses` = error page host

**Cek 3: Walled Garden sudah dibuat?**
- Winbox → `IP` → `Hotspot` → `Walled Garden`
- Cari entry dengan `dst-host` = error page host
- Pastikan `action=allow`

**Cek 4: User sudah login (punya IP)?**
- Redirect hanya bekerja jika user sudah login
- Jika user belum login, mereka akan gagal login (user disabled)

**Solusi:**
1. Pastikan error page URL bisa diakses dari router
2. Pastikan user sudah login sebelum diisolir
3. Atau isolir user saat mereka sedang online

---

## ✅ Testing

### Test 1: Isolir User yang Sudah Login
1. User login hotspot
2. Admin isolir user dari dashboard
3. User coba akses website (google.com, dll)
4. **Expected:** Redirect ke error page ✅

### Test 2: Unisolir User
1. User terisolir
2. Admin unisolir user dari dashboard
3. User coba login hotspot
4. **Expected:** Login berhasil ✅

### Test 3: Isolir User yang Belum Login
1. User belum login hotspot
2. Admin isolir user dari dashboard
3. User coba login hotspot
4. **Expected:** Login gagal (user disabled) ✅
5. **Note:** Redirect tidak terjadi karena belum ada IP

---

## 📝 Summary

1. ✅ Cleanup lebih agresif - hapus semua IP binding dan NAT rules
2. ✅ Redirect pakai NAT redirect saja (lebih reliable)
3. ✅ Walled Garden untuk error page URL
4. ⚠️ Redirect hanya bekerja untuk user yang sudah login
5. ⚠️ Error page URL harus bisa diakses dari router

---

**Status:** ✅ Perbaikan selesai! Silakan test lagi.





