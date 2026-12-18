# Mini Cup Live Center — Frontend (React + Vite + Tailwind CSS)

Frontend website eksternal yang ringan untuk menampilkan **Leaderboard**, **Bagan Pool & Knockout**, serta **Live & History Pertandingan** secara real-time dari REST JSON API modul Odoo 16 `mini_cup` (`https://fc.valvindo.com/api/minicup/*`).

## Fitur Utama

- **Deteksi Format Otomatis**: otomatis mengenali apakah turnamen sedang berjalan menggunakan **Liga (Full Round Robin)**, **Penyisihan Pool + Knockout**, atau **Knockout Langsung**, lalu menyesuaikan tab & tampilan.
- **Multi-Cabor & 3 Kelas Terpisah**: tab cabor dinamis (`Tenis Meja` + cabor baru), dropdown turnamen, dan filter 3 kelas (*Grade A+ & A*, *Grade B*, *Grade C*).
- **Leaderboard**:
  - Mode **Pool**: grid kartu klasemen per Pool lengkap dengan Meja, Jadwal, badge **`LOLOS`**, dan badge Grade Asal (`A+`/`A`/`B`/`C`).
  - Mode **Liga**: tabel klasemen penuh dengan medali Top 3, selisih set & poin, serta info tiebreaker Head-to-Head.
  - Klik nama peserta untuk langsung melihat riwayat pertandingannya.
- **Bagan Visual Pool + Knockout + Podium** *(ala BCM Cup)*: Pool Kiri → Knockout Kiri → Final & Podium Tengah (*Juara 1, Juara 2, Juara 3 Bersama*) ← Knockout Kanan ← Pool Kanan.
- **Live, Jadwal & History Pertandingan**: filter *Live*, *History Selesai*, *Terjadwal*, filter babak (*Pool/Liga* vs *Knockout*), kotak pencarian instan, chip skor Set 1–5, badge **DEUCE / JUS**, **WO**, **BYE**, dan modal detail match (dengan tombol **Salin Link**).
- **Auto-Refresh 15 Detik & Mode Demo**: siap untuk dipasang di TV/proyektor venue, plus tombol toggle **Mode Demo** untuk simulasi tampilan penuh.

---

## Cara Menjalankan

### Opsi 1: Lokal di Laptop (Membutuhkan Node.js 18+)
```powershell
cd "D:\IT INFRA INTERN\Project Magang\Test\mini_cup_fe"
npm install
npm run dev
```
Lalu buka **`http://localhost:5173`** di browser. *(Saat dev, Vite otomatis mem-proxy `/api/minicup/*` ke `VITE_API_BASE_URL` di `.env`.)*

### Opsi 2: Langsung via Docker (Tanpa Install Node.js di Windows!)
Image akhirnya hanya memakai `nginx:alpine` (~15 MB RAM):
```powershell
cd "D:\IT INFRA INTERN\Project Magang\Test\mini_cup_fe"
docker build -t mini-cup-fe .
docker run -d --name mini-cup-fe -p 3000:80 mini-cup-fe
```
Lalu buka **`http://localhost:3000`** di browser!

### Konfigurasi URL Odoo (`.env` & `nginx.conf`)
Secara default, frontend memakai **proxy same-origin (`/api/minicup/*`)** baik saat `npm run dev` maupun lewat Docker Nginx, sehingga aman dari kendala CORS maupun sertifikat SSL.
- Untuk mengganti target saat dev lokal, ubah `VITE_API_PROXY_TARGET` di `.env`:
  ```env
  VITE_API_PROXY_TARGET=https://fc.valvindo.com
  VITE_API_BASE_URL=
  VITE_AUTO_REFRESH_SECONDS=15
  ```
- Untuk mengubah target di Docker Nginx, edit baris `proxy_pass` di `nginx.conf` lalu rebuild image.
