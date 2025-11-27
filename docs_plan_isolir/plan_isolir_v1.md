# Plan Isolir v1 – PPPoE Profile + Captive Portal

## Ringkasan

Strategi ini mengisolasi pelanggan dengan mengganti profil PPPoE mereka ke `isolir-profile` sehingga mereka menerima IP dari pool khusus dan diarahkan ke halaman notifikasi (landing page) melalui Hotspot atau Web Proxy. Cocok untuk RouterOS v6/v7 karena hanya memanfaatkan fitur standar PPP, Hotspot, firewall, dan proxy.

## Prasyarat

- RouterOS v6/v7 dengan PPPoE server aktif.
- Halaman isolir (bisa pakai backend `isolir-error-page.html` atau file statis di router).
- Backend/otomasi yang mampu mengubah profil PPP dan mengelola address-list.

## Konfigurasi Router

1. **IP Pool Isolir**
   - IP → Pools → Add: `pool-isolir`, contoh `192.168.100.10-192.168.100.50`.
   - Pastikan jaringan isolir terhubung ke bridge/interface yang dilewati PPPoE (atau VLAN khusus isolir).
2. **Profil PPP Isolir**
   - PPP → Profiles → Add: `isolir-profile`.
   - Remote Address Pool: `pool-isolir`.
   - Local Address/DNS opsional (mis. 8.8.8.8).
   - Rate Limit/Mangle/Queue: sesuaikan (mis. `64k/64k`) agar pelanggan lambat.
3. **Hotspot sebagai Captive Portal (opsi A)**
   - IP → Hotspot → Setup pada interface PPP.
   - Authentication default (http login).
   - User profile `isolir-pppoe` atau modifikasi halaman login jadi pesan tunggakan.
   - Allow backend IP di Walled Garden.
4. **Web Proxy sebagai Landing Page (opsi B)**
   - IP → Web Proxy: enable, port 8080/80.
   - Siapkan HTML landing (server backend atau file-list router).
   - NAT: redirect trafik HTTP klien isolir (`dstnat` → proxy/landing).
5. **Firewall Address-List & Filter**
   - IP → Firewall → Address List: `delinquent` berisi IP pelanggan menunggak (otomatisasi backend).
   - Filter:
     - Drop forward dari `delinquent`.
     - Allow khusus ke landing page/DNS (mis. 8.8.8.8) agar notifikasi tetap bisa diakses.

## Alur Operasional

1. Backend mendeteksi telat bayar → set profil PPP `isolir-profile` dan masukkan IP ke address-list `delinquent`.
2. Klien reconnect PPP → memperoleh IP pool isolir → akses HTTP diarahkan ke Hotspot/Web Proxy → melihat notifikasi.
3. Setelah lunas → backend set profil default & hapus IP dari `delinquent` → akses normal kembali.

## Integrasi Backend

- Endpoint isolir PPP:
  - RouterOS API `ppp/secret/set profile=isolir-profile comment="ISOLIR ..."`.
  - Tambahkan IP klien ke `delinquent`.
- Endpoint unisolir:
  - `ppp/secret/set profile=default comment=""`.
  - Hapus IP dari `delinquent`.
- Opsional: simpan riwayat isolasi, nominal, timestamp di database.

## Pengaturan Notifikasi

- Hotspot: modifikasi login page atau gunakan backend `isolir-error-page.html`.
- Web Proxy: landing page statis yang memuat pesan “Akun tertunda pembayaran” + kontak/pembayaran.

## Pro & Kontra

| Pro                                                                      | Kontra                                                              |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Tidak perlu disable user PPP, login tetap tercatat.                      | Butuh hotspot atau proxy tambahan untuk menampilkan halaman isolir. |
| Kompatibel semua RouterOS karena pakai fitur dasar PPP/Hotspot/Firewall. | HTTPS redirect penuh sulit tanpa solusi tambahan (mis. DNS spoof).  |
| Mudah diotomasi via backend (profile switch + address-list).             | Membutuhkan pool isolir dan IP tambahan.                            |

## Catatan Hotspot

- Hotspot dipakai hanya sebagai captive portal; user PPP tidak perlu memasukkan kredensial hotspot.
- Halaman isolir bisa memanfaatkan backend (fetch ke `http://backend/public/isolir-error-page.html`) atau file lokal router.
- Pastikan `Open Status Page = http-login` agar auto redirect berlangsung.
