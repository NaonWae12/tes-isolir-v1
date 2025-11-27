# Plan Isolir v2 – PPPoE Isolir Tanpa Pool Terpisah

## Ringkasan

Metode ini mempertahankan IP klien dalam satu segmen (mis. 192.168.100.0/24) tanpa pool khusus, tetapi menegakkan isolasi via firewall dan (opsional) profil PPP/queue. Tujuan: klien tetap online dengan IP lama, namun tidak bisa mengakses jaringan internal atau sesama klien.

## Prasyarat

- RouterOS v6/v7 dengan PPPoE server.
- Subnet bersama (contoh 192.168.100.0/24) yang digunakan semua klien.
- (Opsional) profil isolir untuk pembatasan bandwidth.

## Konfigurasi Router

1. **Subnet Shared**
   - Pastikan PPPoE server menyediakan alamat dalam subnet yang sama untuk semua klien.
2. **Profil PPP Isolir (opsional)**
   - `ppp profile add name=isolate-use-only local-address=192.168.100.1 remote-address=192.168.100.2 dns=8.8.8.8`.
   - Bisa dipakai hanya untuk klien isolir untuk memberi rate-limit khusus.
3. **PPP Secrets**
   ```
   /ppp secret add name=client1 password=**** profile=isolate-use-only service=pppoe
   ```
   - Jika klien normal, tetap gunakan profil default.
4. **Firewall Filter**
   - Isolasi antar klien:
     ```
     /ip firewall filter add chain=forward src-address=192.168.100.0/24 dst-address=192.168.100.0/24 action=drop comment="Isolasi antar PPPoE"
     ```
   - Batasi akses ke jaringan privat lain:
     ```
     /ip firewall filter add chain=forward src-address=192.168.100.0/24 dst-address=192.168.0.0/16,10.0.0.0/8,172.16.0.0/12 action=drop
     ```
   - Kabulkan internet:
     ```
     /ip firewall filter add chain=forward src-address=192.168.100.0/24 dst-address=0.0.0.0/0 action=accept
     ```
5. **NAT**
   ```
   /ip firewall nat add chain=srcnat src-address=192.168.100.0/24 out-interface=<WAN> action=masquerade
   ```

## Opsional: Address-List untuk Klien Telat Bayar

- Tambah entry `delinquent` dan buat rule drop hanya untuk IP pada list tersebut. Hal ini memungkinkan isolir selektif tanpa memblokir semua klien.

## Notifikasi/Portal

- Bisa ditambahkan lewat Hotspot/portal jika ingin menampilkan pesan isolir.
- Alternatif lain: script PPPoE untuk mengirim notifikasi/log ke backend.

## Alur Operasional

1. Klien tetap berada di subnet 192.168.100.0/24.
2. Rule firewall mencegah akses antar klien dan ke jaringan privat.
3. Internet diizinkan sesuai kebijakan (dengan NAT).
4. Saat ingin melepas isolir, cukup hapus rule/address-list terkait atau ganti profil PPP.

## Kelebihan & Kekurangan

| Pro                                                    | Kontra                                                                   |
| ------------------------------------------------------ | ------------------------------------------------------------------------ |
| Tidak perlu pool baru; IP klien tetap.                 | Tidak otomatis memberikan pesan isolir (tanpa portal tambahan).          |
| Firewall mudah diatur, cocok untuk isolir antar klien. | Jika ingin notifikasi visual, butuh mekanisme tambahan (Hotspot/portal). |
| Kompatibel semua RouterOS.                             | Manajemen rule bisa kompleks jika klien banyak.                          |

## Tips

- Backup konfigurasi sebelum perubahan.
- Gunakan penamaan profil/secret yang konsisten.
- Uji bertahap: ping antar klien, akses internet, cek log firewall.
