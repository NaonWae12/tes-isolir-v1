# 🧪 Test Isolir Hotspot User

## Tujuan
Test isolir hotspot user berdasarkan username/name untuk memastikan berhasil.

## Cara Kerja
- **Method**: Disable hotspot user (`disabled=yes`)
- **Effect**: User tidak bisa login hotspot
- **Kick Session**: User yang sedang online akan di-kick otomatis

## Step-by-Step Testing

### 1. Get List Hotspot Users
```bash
GET http://localhost:3001/api/isolations/hotspot-users/ROUTER_ID
```

**Expected Response:**
```json
[
  {
    "name": "user1",
    "disabled": false,
    "comment": ""
  },
  {
    "name": "user2",
    "disabled": true,
    "comment": "Isolir 2024-01-01"
  }
]
```

---

### 2. Isolir Hotspot User
```bash
POST http://localhost:3001/api/isolations/isolate-hotspot-user
Content-Type: application/json

{
  "routerId": "ROUTER_ID",
  "username": "user1",
  "reason": "Tagihan belum dibayar"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Hotspot user \"user1\" berhasil diisolir",
  "username": "user1",
  "routerId": "router-id"
}
```

**Yang dilakukan:**
- ✅ Disable user (`disabled=yes`)
- ✅ Update comment (jika ada)
- ✅ Kick user dari session aktif (jika sedang online)

---

### 3. Verify di RouterOS (via Winbox/Terminal)

**Cek user status:**
```
/ip/hotspot/user/print where name=user1
```

**Expected:**
- `disabled=yes`
- Comment sesuai dengan reason

**Cek active sessions:**
```
/ip/hotspot/active/print where user=user1
```

**Expected:**
- Tidak ada session aktif (user sudah di-kick)

---

### 4. Test dari Device

**Test 1: Login Hotspot**
- Coba login dengan username yang diisolir
- **Expected:** ❌ Login gagal / "User disabled"

**Test 2: Jika Sudah Login**
- Jika user sudah login sebelum diisolir
- **Expected:** ❌ Session di-kick, user ter-logout

---

### 5. Check Status via API
```bash
GET http://localhost:3001/api/isolations/check-hotspot-user/ROUTER_ID/user1
```

**Expected Response:**
```json
{
  "username": "user1",
  "routerId": "router-id",
  "isIsolated": true
}
```

---

### 6. Unisolir Hotspot User
```bash
POST http://localhost:3001/api/isolations/unisolate-hotspot-user
Content-Type: application/json

{
  "routerId": "ROUTER_ID",
  "username": "user1"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Hotspot user \"user1\" berhasil di-unisolir",
  "username": "user1",
  "routerId": "router-id"
}
```

---

### 7. Verify Unisolir

**Test dari device:**
- Coba login hotspot dengan username yang sudah di-unisolir
- **Expected:** ✅ Login berhasil

---

## ✅ Success Criteria

1. ✅ User berhasil di-disable
2. ✅ User tidak bisa login hotspot
3. ✅ Session aktif di-kick (jika ada)
4. ✅ Check status API return `isIsolated: true`
5. ✅ Unisolir berhasil, user bisa login lagi

---

## 🐛 Troubleshooting

### User masih bisa login
- Cek apakah user benar-benar disabled: `/ip/hotspot/user/print where name=USERNAME`
- Cek apakah ada session aktif yang belum di-kick
- Restart hotspot service jika perlu

### Error "User tidak ditemukan"
- Pastikan username benar (case-sensitive)
- Cek apakah hotspot aktif di router
- Cek apakah user ada di router

### Session tidak di-kick
- Warning ini tidak critical, user tetap tidak bisa login lagi
- Bisa kick manual: `/ip/hotspot/active/remove [find user=USERNAME]`

---

## 💡 Perbedaan dengan Isolir IP

| Aspek | Isolir IP | Isolir Hotspot User |
|-------|-----------|---------------------|
| **Method** | Address-list + Firewall | Disable user |
| **Target** | IP Address | Username/Name |
| **Effect** | Block semua traffic | Block login hotspot |
| **Kick Session** | Flush connection | Remove active session |
| **Use Case** | PPPoE client | Hotspot client |

---

**Status:** ✅ Siap untuk testing!

