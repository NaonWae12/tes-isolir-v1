# 🧪 Test Isolir IP (PPPoE)

## Tujuan
Test isolir via IP untuk memastikan berhasil sebelum implementasi redirect.

## Step-by-Step Testing

### 1. Setup Isolir Rules (Sekali)
```bash
POST http://localhost:3001/api/isolations/setup/ROUTER_ID
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Isolir rules setup completed",
  "routerId": "router-id"
}
```

**Yang dilakukan:**
- ✅ Buat address-list "isolir"
- ✅ Buat firewall filter rule untuk drop traffic
- ⏭️ Skip NAT redirect (akan ditambahkan nanti)

---

### 2. Isolir IP Test
```bash
POST http://localhost:3001/api/isolations/isolate-ip
Content-Type: application/json

{
  "routerId": "ROUTER_ID",
  "ipAddress": "192.168.1.100",
  "reason": "Test isolir"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "IP 192.168.1.100 berhasil diisolir",
  "ipAddress": "192.168.1.100",
  "routerId": "router-id"
}
```

---

### 3. Verify di RouterOS (via Winbox/Terminal)

**Cek address-list:**
```
/ip/firewall/address-list/print where list=isolir
```

**Expected:**
- IP test muncul di list
- Comment sesuai dengan reason

**Cek firewall filter:**
```
/ip/firewall/filter/print where comment="isolir user"
```

**Expected:**
- Ada rule dengan `src-address-list=isolir` dan `action=drop`

---

### 4. Test dari Device yang Di-isolir

**Test 1: Ping**
```bash
ping 8.8.8.8
```
**Expected:** ❌ Timeout / Request timeout

**Test 2: HTTP Request**
```bash
curl http://google.com
```
**Expected:** ❌ Timeout / Connection refused

**Test 3: DNS**
```bash
nslookup google.com
```
**Expected:** ❌ Timeout (karena semua traffic di-drop)

---

### 5. Check Status via API
```bash
GET http://localhost:3001/api/isolations/check-ip/ROUTER_ID/192.168.1.100
```

**Expected Response:**
```json
{
  "ipAddress": "192.168.1.100",
  "routerId": "router-id",
  "isIsolated": true
}
```

---

### 6. Unisolir IP
```bash
POST http://localhost:3001/api/isolations/unisolate-ip
Content-Type: application/json

{
  "routerId": "ROUTER_ID",
  "ipAddress": "192.168.1.100"
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "IP 192.168.1.100 berhasil di-unisolir",
  "ipAddress": "192.168.1.100",
  "routerId": "router-id",
  "removedCount": 1
}
```

---

### 7. Verify Unisolir

**Test dari device:**
```bash
ping 8.8.8.8
```
**Expected:** ✅ Success (jika sebelumnya bisa ping)

---

## ✅ Success Criteria

1. ✅ IP berhasil ditambahkan ke address-list
2. ✅ Firewall rule berhasil dibuat
3. ✅ Device yang di-isolir tidak bisa akses internet
4. ✅ Check status API return `isIsolated: true`
5. ✅ Unisolir berhasil, device bisa akses internet lagi

---

## 🐛 Troubleshooting

### IP tidak terisolir
- Cek apakah IP benar-benar ada di address-list
- Cek apakah firewall filter rule ada
- Cek urutan firewall rules (rule isolir harus di atas rule allow lainnya)

### Connection tracking tidak flush
- Warning ini tidak critical, rules tetap berlaku
- Bisa flush manual: `/ip/firewall/connection/remove src-address=IP`

### Device masih bisa akses internet
- Cek apakah IP benar-benar di address-list
- Cek apakah ada rule lain yang allow traffic dari IP tersebut
- Cek firewall rules order

---

**Setelah isolir berhasil, baru kita implementasi redirect ke error page!** 🚀

