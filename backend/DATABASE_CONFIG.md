# Database Configuration

Database sudah dikonfigurasi dengan:
- **Nama Database:** `db_tes_isolir`
- **Host:** `localhost`
- **Port:** `3306`
- **User:** `root`
- **Password:** (kosong)

## Environment Variable

Pastikan file `backend/.env` berisi:

```env
DATABASE_URL="mysql://root@localhost:3306/db_tes_isolir?schema=public"
```

Atau jika ada password:
```env
DATABASE_URL="mysql://root:password@localhost:3306/db_tes_isolir?schema=public"
```

## Migration Status

✅ Migration sudah dijalankan dan database schema sudah dibuat.

Tables yang tersedia:
- `Router` - Data router MikroTik
- `Device` - Data device yang bisa diisolir
- `Isolation` - History isolasi device

