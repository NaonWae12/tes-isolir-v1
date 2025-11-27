# 🔧 Troubleshooting Connection Issue

## Masalah
- Test connection timeout setelah 8 detik
- Error: "Timed out after 8 seconds"
- Frontend error: "ERR_CONNECTION_REFUSED"

## Analisis

### 1. Backend Status
Error `ERR_CONNECTION_REFUSED` di frontend menunjukkan:
- Backend mungkin tidak running
- Atau backend crash saat handle request

**Cek:**
```bash
# Pastikan backend running
cd backend
npm run dev
```

### 2. Timeout Configuration
- **Sebelum:** 8 detik (terlalu pendek)
- **Sesudah:** 10 detik (sama dengan wifi_net) ✅

### 3. Library
- ✅ Sudah ganti ke `node-routeros@1.6.8` (sama dengan wifi_net)

### 4. Network/Firewall
Jika di wifi_net berhasil tapi di sistem ini gagal:
- Cek apakah IP/port sama
- Cek apakah ada firewall rule yang berbeda
- Cek apakah router API masih enabled

## Perbaikan yang Sudah Diterapkan

1. ✅ Timeout: 8s → 10s (sama dengan wifi_net)
2. ✅ Library: `routeros` → `node-routeros@1.6.8`
3. ✅ Test connection: Create fresh client (tidak reuse)
4. ✅ Proper error handling dengan close()

## Testing Steps

1. **Restart Backend:**
```bash
cd backend
npm run dev
```

2. **Test dari Postman/curl:**
```bash
curl -X POST http://localhost:3001/api/routers/test \
  -H "Content-Type: application/json" \
  -d '{
    "host": "192.168.5.11",
    "username": "admin",
    "password": "password",
    "port": 8728
  }'
```

3. **Cek Backend Logs:**
- Lihat apakah ada error di console
- Cek apakah request sampai ke backend

4. **Compare dengan wifi_net:**
- Test dengan kredensial yang sama
- Cek apakah IP/port sama
- Cek apakah ada perbedaan network path

## Kemungkinan Penyebab

1. **Backend tidak running** - Restart backend
2. **Network issue** - Cek koneksi ke router
3. **Firewall blocking** - Cek firewall rules
4. **Router API disabled** - Enable di RouterOS
5. **Wrong credentials** - Cek username/password

## Next Steps

1. Restart backend server
2. Test dengan kredensial yang sama dengan wifi_net
3. Cek backend logs untuk detail error
4. Compare network path dengan wifi_net

