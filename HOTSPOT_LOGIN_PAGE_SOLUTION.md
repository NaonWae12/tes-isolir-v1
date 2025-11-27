# 🔧 Solusi: Redirect via Hotspot Login Page

## Masalah
NAT redirect tidak bekerja meskipun error page bisa diakses dari router.

## Solusi: Pakai Hotspot Login Page

### Strategy:
1. User yang di-disable akan otomatis di-redirect ke login page oleh hotspot
2. Kita customize login page untuk redirect ke error page
3. Atau setup hotspot server dengan redirect URL

---

## Implementasi: Custom Login Page

### Step 1: Upload Custom Login Page ke Router

**File:** `backend/public/hotspot-login-redirect.html`

```html
<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="refresh" content="0;url=http://192.168.5.252:3001/public/isolir-error-page.html">
    <title>Redirecting...</title>
</head>
<body>
    <p>Redirecting to error page...</p>
    <script>
        window.location.href = "http://192.168.5.252:3001/public/isolir-error-page.html";
    </script>
</body>
</html>
```

**Upload ke router:**
```bash
# Via Winbox: Files → Upload hotspot-login-redirect.html ke folder hotspot
# Atau via API (akan diimplementasikan)
```

### Step 2: Setup Hotspot Server dengan Custom Login Page

**Via Winbox:**
- `IP` → `Hotspot` → `Server Profiles` → Pilih profile
- Tab `Login` → `HTML Directory` → Pilih folder yang berisi `hotspot-login-redirect.html`
- Atau `Login` → `Login By` → `http-chap` + custom HTML

---

## Alternatif: Pakai Hotspot User Profile dengan Redirect URL

### Setup Profile dengan Redirect URL

**Via API:**
```typescript
// Buat profile isolir dengan redirect URL
await api.write('/ip/hotspot/user/profile/add', [
  '=name=isolir-profile',
  '=open-status-page=http',
  '=status-autorefresh=1s',
  '=shared-users=1',
  '=rate-limit=0',
  '=comment=ISOLIR_PROFILE',
])

// Assign profile ke user
await api.write('/ip/hotspot/user/set', [
  '=.id=USER_ID',
  '=profile=isolir-profile',
])
```

**Tapi masalahnya:** User yang di-disable tidak bisa login, jadi redirect URL tidak bekerja.

---

## Solusi Terbaik: NAT Redirect dengan Prioritas Tinggi

### Problem:
NAT redirect mungkin tidak bekerja karena:
1. Ada rule lain yang lebih prioritas
2. Hotspot sudah handle redirect sendiri
3. IP user tidak match dengan NAT rule

### Solusi:
1. **Pastikan NAT redirect rules dibuat dengan benar**
2. **Pastikan rules di atas hotspot rules** (prioritas lebih tinggi)
3. **Test dari user device** (bukan dari router)

---

## Testing

### Test 1: Cek NAT Redirect Rules
```bash
# Dari Winbox terminal:
/ip/firewall/nat/print where comment~"ISOLIR_HOTSPOT_REDIRECT"
```

**Expected:** Ada rules dengan:
- `src-address` = IP user
- `action` = `redirect`
- `to-addresses` = IP backend server

### Test 2: Test Redirect dari User Device
1. User login hotspot
2. Admin isolir user
3. User coba akses website (google.com)
4. **Expected:** Redirect ke error page

### Test 3: Cek Prioritas NAT Rules
```bash
# Dari Winbox terminal:
/ip/firewall/nat/print
```

**Pastikan:** NAT redirect rules untuk isolir ada di **atas** hotspot rules.

---

## Next Steps

1. ✅ Cek apakah NAT redirect rules sudah dibuat
2. ✅ Cek prioritas NAT rules
3. ✅ Test dari user device (bukan dari router)
4. ⬜ Jika masih tidak bekerja, implementasi custom login page

---

**Status:** 🔍 Masih dalam investigasi





