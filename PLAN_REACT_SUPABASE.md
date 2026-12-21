# Rancangan Rencana Migrasi Backend: Full Website React + Supabase (Tanpa Odoo)

Dokumen ini adalah rancangan teknis (*blueprint*) untuk memindahkan seluruh backend **Mini Cup** dan **Tournament Registration** dari **Odoo 16** ke ekosistem **React + Vite + Supabase**, sehingga **semua proses**—mulai dari registrasi peserta, manajemen karyawan & cabor, pembuatan turnamen dari data registrasi, pemilihan format turnamen, generate pool/bagan/jadwal, input & validasi skor, perhitungan klasemen otomatis, sampai tampilan publik *real-time*—berjalan langsung di website.

> [!NOTE]
> Prinsip utama rancangan ini: **mempertahankan seluruh aturan bisnis, validasi, struktur kelas/grade, dan alur kerja yang sudah berjalan di modul Odoo (`tournament_registration` + `mini_cup`)**, tetapi dieksekusi 100% di **React + Supabase (PostgreSQL, Auth, RLS, Realtime, & SQL RPC/Functions)**.

---

## 1. Perbandingan Arsitektur (Saat Ini vs Target)

### Saat Ini (Odoo + React Read-Only)
- Frontend React (`mini_cup_fe`) hanya **membaca** data dari REST API Odoo (`/api/minicup/*`) dengan polling tiap 15 detik.
- Form registrasi masih berupa file HTML statis di `iframe` (`/registrasi/index.html`) dan memanggil JSON-RPC Odoo langsung dengan **kredensial admin yang tertanam di JS client** (`public/registrasi/api.js`) — ini berisiko secara keamanan.
- Pembuatan turnamen, import peserta, generate jadwal/pool/knockout, dan input skor **harus dilakukan di backend Odoo**.

### Target (100% React + Supabase)

```mermaid
flowchart LR
    subgraph Client["React + Vite (mini_cup_fe)"]
        Pub["Halaman Publik<br/>(Registrasi, Leaderboard, Bagan, Live &amp; History)"]
        Adm["Panel Panitia / Admin<br/>(Master, Turnamen, Import, Pool/KO, Input Skor)"]
    end

    subgraph SB["Supabase Backend"]
        Auth["Supabase Auth<br/>(Login Admin &amp; Panitia/Wasit)"]
        DB[("PostgreSQL + RLS<br/>(Master, Registrasi, Turnamen, Match, Klasemen)")]
        RPC["SQL Functions / RPC<br/>(Import Peserta, Selesai Match Atomik, Recompute Klasemen)"]
        RT["Supabase Realtime<br/>(Push Update Skor &amp; Klasemen Live)"]
    end

    Pub -->|"Public Read / Submit Registrasi (RPC)"| DB
    Pub -->|"Cari Karyawan &amp; Daftar"| RPC
    Adm -->|"JWT Login"| Auth
    Adm -->|"CRUD Sesuai Role (RLS)"| DB
    Adm -->|"Aksi Kompleks (Transaksional)"| RPC
    DB --> RT
    RT -->|"Live Sync"| Pub
    RT -->|"Live Sync"| Adm
```

**Keuntungan utama:**
- Tidak perlu ketergantungan server Odoo, proxy Vite/Nginx ke Odoo, maupun masalah CORS/SSL internal.
- Celah keamanan hardcode login `admin/admin` di sisi browser **hilang total** (diganti Supabase Auth + Row Level Security).
- Update skor dari wasit bisa langsung tampil di layar penonton via **Supabase Realtime** tanpa menunggu polling 15 detik.
- Semua data turnamen, registrasi, dan riwayat pertandingan terpusat dalam satu database PostgreSQL yang mudah di-backup dan di-export.

---

## 2. Pemetaan Lengkap Model Odoo → Tabel Supabase

Setiap model dari modul `tournament_registration` dan `mini_cup` dipetakan 1:1 agar alur sistem tetap identik dengan Odoo:

| Model Odoo Lama | Tabel Supabase Baru | Fungsi Utama |
|---|---|---|
| `res.users` + group `Mini Cup / User` & `Manager` | `auth.users` + `user_profiles` | Autentikasi & role (`admin`, `committee`) |
| `hr.employee` | `employees` | Master data karyawan (nama, NIK/kode opsional, departemen, gender, aktif) |
| `tournament.registration` | `registrations` | Pendaftaran peserta per cabor & grade (`draft`, `registered`, `cancelled`) |
| `mini_cup.sport` | `sports` | Master cabor + default aturan set, deuce, & poin klasemen |
| `mini_cup.division` | `divisions` | Master kelas/grade per cabor (`A_PLUS_A`, `B`, `C`, varian opsional `B_C`) |
| `mini_cup.tournament` | `tournaments` | Event turnamen, pilihan format, mode B&C, penentuan juara 3, & snapshot aturan |
| `mini_cup_tournament_division_rel` | `tournament_divisions` | Relasi many-to-many kelas aktif per turnamen |
| `mini_cup.pool` | `pools` | Pool penyisihan per `(tournament, division)` untuk format `pool_knockout` |
| `mini_cup.participant` | `participants` | Peserta yang sudah masuk turnamen & kelas tertentu (terhubung ke registrasi & employee) |
| `mini_cup.match` | `matches` | Pertandingan penyisihan/liga maupun knockout lengkap dengan struktur bagan & WO |
| `mini_cup.match.set` | `match_sets` | Rincian skor per set (Set 1–5) + status valid & flag Deuce/Jus |
| `mini_cup.standing` | `standings` | Tabel klasemen tersimpan per `(tournament, division)` atau per pool |

> [!TIP]
> **Peningkatan fleksibilitas registrasi dibanding Odoo:** Di Odoo lama, `tournament.registration` memakai kolom statis boolean (`tenis_meja`, `badminton`, `futsal`) dan `grade_*`. Di Supabase, disarankan **menyimpan pilihan cabor registrasi secara relasional** (`registration_sports`: `registration_id`, `sport_id`, `grade`), sehingga saat nanti menambah cabor baru (misal *Voli* atau *Catur*), tidak perlu mengubah struktur tabel lagi! (Untuk masa transisi, UI form registrasi tetap terasa sama persis.)

---

## 3. Rancangan Skema Database Supabase (ERD & SQL Inti)

```mermaid
erDiagram
    employees ||--o{ registrations : "mendaftar"
    registrations ||--o{ registration_sports : "memilih"
    sports ||--o{ registration_sports : "cabor"
    sports ||--o{ divisions : "memiliki kelas"
    sports ||--o{ tournaments : "jenis cabor"
    tournaments ||--o{ tournament_divisions : "mengaktifkan"
    divisions ||--o{ tournament_divisions : "dipakai di"
    tournaments ||--o{ pools : "punya pool"
    divisions ||--o{ pools : "kelas pool"
    tournaments ||--o{ participants : "diikuti"
    divisions ||--o{ participants : "kelas peserta"
    pools ||--o{ participants : "anggota pool"
    registrations ||--o{ participants : "sumber import"
    employees ||--o{ participants : "karyawan"
    tournaments ||--o{ matches : "jadwal"
    divisions ||--o{ matches : "kelas match"
    pools ||--o{ matches : "match pool"
    matches ||--o{ match_sets : "skor set"
    participants ||--o{ standings : "peringkat"
    tournaments ||--o{ standings : "klasemen"
    divisions ||--o{ standings : "kelas klasemen"
    pools ||--o{ standings : "pool klasemen"
```

### Contoh DDL SQL Inti (Supabase PostgreSQL)

```sql
-- 1. Profil role user (terhubung ke Supabase Auth)
create table public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('admin', 'committee')) default 'committee',
  created_at timestamptz not null default now()
);

-- 2. Master karyawan (pengganti hr.employee)
create table public.employees (
  id bigserial primary key,
  employee_code text unique,
  name text not null,
  department text default '',
  gender text check (gender in ('male', 'female', 'other')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Master cabang olahraga (pengganti mini_cup.sport)
create table public.sports (
  id bigserial primary key,
  code text not null unique, -- table_tennis, badminton, futsal, dst
  name text not null,
  sequence int not null default 10,
  active boolean not null default true,
  description text,
  scoring_type text not null check (scoring_type in ('set_based', 'score_based')) default 'set_based',
  sets_to_win int not null default 3,
  points_per_set int not null default 11,
  use_deuce boolean not null default true,
  deuce_min_diff int not null default 2,
  max_point_cap int not null default 0, -- 0 = tanpa batas (Tenis Meja), 30 = Badminton
  allow_draw boolean not null default false,
  win_points int not null default 2,
  draw_points int not null default 0,
  loss_points int not null default 1,
  forfeit_loss_points int not null default 0,
  walkover_direct_score int not null default 3,
  created_at timestamptz not null default now()
);

-- 4. Master kelas / grade per cabor (pengganti mini_cup.division)
create table public.divisions (
  id bigserial primary key,
  sport_id bigint not null references public.sports(id) on delete cascade,
  code text not null, -- A_PLUS_A, B, C, B_C
  name text not null,
  sequence int not null default 10,
  color int not null default 0,
  active boolean not null default true,
  default_in_tournament boolean not null default true,
  allowed_grades text[] not null default '{}', -- contoh: {'a_plus','a'}
  description text,
  unique (sport_id, code)
);

-- 5. Registrasi peserta (pengganti tournament.registration)
create table public.registrations (
  id bigserial primary key,
  employee_id bigint not null references public.employees(id) on delete restrict,
  event_year int not null default extract(year from now()), -- opsi agar multi-periode tetap rapi
  registration_date date not null default current_date,
  state text not null check (state in ('draft', 'registered', 'cancelled')) default 'registered',
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Detail cabor & grade yang dipilih pada satu registrasi (mendukung multi-cabor dinamis)
create table public.registration_sports (
  id bigserial primary key,
  registration_id bigint not null references public.registrations(id) on delete cascade,
  sport_id bigint not null references public.sports(id) on delete restrict,
  grade text not null check (grade in ('a_plus', 'a', 'b', 'c', 'other')),
  unique (registration_id, sport_id)
);

-- 6. Turnamen (pengganti mini_cup.tournament)
create table public.tournaments (
  id bigserial primary key,
  code text unique, -- auto-generate mis. MC-2026-001
  name text not null,
  sport_id bigint not null references public.sports(id),
  date_start date not null default current_date,
  date_end date,
  location text,
  state text not null check (state in ('draft', 'ongoing', 'done', 'cancelled')) default 'draft',
  tournament_format text not null check (tournament_format in ('league', 'pool_knockout', 'knockout_only')) default 'pool_knockout',
  third_place_mode text not null check (third_place_mode in ('shared', 'playoff')) default 'shared',
  bc_division_mode text not null check (bc_division_mode in ('separate', 'merged')) default 'separate',
  -- Snapshot aturan pertandingan (dicopy dari sports saat create, bisa diubah sesuai aturan status)
  sets_to_win int not null default 3,
  points_per_set int not null default 11,
  use_deuce boolean not null default true,
  deuce_min_diff int not null default 2,
  max_point_cap int not null default 0,
  allow_draw boolean not null default false,
  win_points int not null default 2,
  draw_points int not null default 0,
  loss_points int not null default 1,
  forfeit_loss_points int not null default 0,
  walkover_direct_score int not null default 3,
  -- Opsi periodisasi registrasi (opsional untuk filter import peserta)
  registration_event_year int,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tournament_divisions (
  tournament_id bigint not null references public.tournaments(id) on delete cascade,
  division_id bigint not null references public.divisions(id) on delete cascade,
  primary key (tournament_id, division_id)
);

-- 7. Pool penyisihan (pengganti mini_cup.pool)
create table public.pools (
  id bigserial primary key,
  tournament_id bigint not null references public.tournaments(id) on delete cascade,
  division_id bigint not null references public.divisions(id) on delete restrict,
  name text not null,
  code text not null,
  sequence int not null default 1,
  bracket_side text not null check (bracket_side in ('left', 'right')) default 'left',
  qualifiers_count int not null default 1 check (qualifiers_count >= 1),
  schedule_datetime timestamptz,
  table_number text,
  unique (tournament_id, division_id, code)
);

-- 8. Peserta turnamen (pengganti mini_cup.participant)
create table public.participants (
  id bigserial primary key,
  tournament_id bigint not null references public.tournaments(id) on delete cascade,
  division_id bigint not null references public.divisions(id) on delete restrict,
  pool_id bigint references public.pools(id) on delete set null,
  registration_id bigint references public.registrations(id) on delete set null,
  employee_id bigint references public.employees(id) on delete set null,
  name text not null,
  department text default '',
  gender text,
  participant_type text not null check (participant_type in ('individual', 'team')) default 'individual',
  player_grade text check (player_grade in ('a_plus', 'a', 'b', 'c', 'other')),
  active boolean not null default true,
  notes text,
  unique (tournament_id, division_id, name)
);

-- Mencegah karyawan yang sama masuk 2x di kelas yang sama dalam 1 turnamen
create unique index idx_unique_active_emp_per_div
  on public.participants (tournament_id, division_id, employee_id)
  where employee_id is not null and active = true;

-- 9. Pertandingan (pengganti mini_cup.match)
create table public.matches (
  id bigserial primary key,
  reference text unique, -- auto-generate mis. MTH-0001
  tournament_id bigint not null references public.tournaments(id) on delete cascade,
  division_id bigint not null references public.divisions(id) on delete restrict,
  stage text not null check (stage in ('group', 'knockout')) default 'group',
  pool_id bigint references public.pools(id) on delete set null,
  knockout_round text check (knockout_round in ('r32', 'r16', 'qf', 'sf', 'third_place', 'final')),
  bracket_side text not null check (bracket_side in ('left', 'right', 'center')) default 'left',
  bracket_position int not null default 1,
  round_number int not null default 1,
  slot_a_label text,
  slot_b_label text,
  source_pool_a_id bigint references public.pools(id) on delete set null,
  source_pool_a_rank int default 1,
  source_pool_b_id bigint references public.pools(id) on delete set null,
  source_pool_b_rank int default 1,
  next_match_id bigint references public.matches(id) on delete set null,
  next_match_slot text check (next_match_slot in ('a', 'b')),
  loser_next_match_id bigint references public.matches(id) on delete set null,
  loser_next_match_slot text check (loser_next_match_slot in ('a', 'b')),
  is_bye boolean not null default false,
  participant_a_id bigint references public.participants(id) on delete set null,
  participant_b_id bigint references public.participants(id) on delete set null,
  match_date timestamptz,
  table_number text,
  state text not null check (state in ('draft', 'in_progress', 'done', 'cancelled')) default 'draft',
  is_walkover boolean not null default false,
  walkover_winner text check (walkover_winner in ('a', 'b')),
  direct_score_a int not null default 0,
  direct_score_b int not null default 0,
  sets_won_a int not null default 0,
  sets_won_b int not null default 0,
  points_a int not null default 0,
  points_b int not null default 0,
  winner_id bigint references public.participants(id) on delete set null,
  loser_id bigint references public.participants(id) on delete set null,
  is_draw boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 10. Skor per set (pengganti mini_cup.match.set)
create table public.match_sets (
  id bigserial primary key,
  match_id bigint not null references public.matches(id) on delete cascade,
  set_number int not null check (set_number >= 1),
  score_a int not null default 0 check (score_a >= 0),
  score_b int not null default 0 check (score_b >= 0),
  winner_side text check (winner_side in ('a', 'b', 'none')) default 'none',
  is_deuce boolean not null default false,
  is_valid boolean not null default false,
  unique (match_id, set_number)
);

-- 11. Klasemen tersimpan (pengganti mini_cup.standing)
create table public.standings (
  id bigserial primary key,
  tournament_id bigint not null references public.tournaments(id) on delete cascade,
  division_id bigint not null references public.divisions(id) on delete cascade,
  pool_id bigint references public.pools(id) on delete set null,
  participant_id bigint not null references public.participants(id) on delete cascade,
  rank int not null default 0,
  matches_played int not null default 0,
  wins int not null default 0,
  draws int not null default 0,
  losses int not null default 0,
  walkover_losses int not null default 0,
  sets_won int not null default 0,
  sets_lost int not null default 0,
  set_diff int not null default 0,
  set_ratio numeric(10,3) not null default 0,
  points_scored int not null default 0,
  points_conceded int not null default 0,
  point_diff int not null default 0,
  point_ratio numeric(10,3) not null default 0,
  standing_points int not null default 0,
  is_qualified boolean not null default false,
  last_updated timestamptz not null default now(),
  unique (tournament_id, division_id, participant_id)
);
```

---

## 4. Alur End-to-End di Website (Meniru Sistem Odoo)

```mermaid
flowchart TD
    S0["1. Registrasi Publik di Website<br/>(Cari Nama Karyawan -> Pilih Cabor &amp; Grade -> Submit)"] --> S1["2. Panitia Kelola Registrasi<br/>(Filter Registered / Draft / Cancelled)"]
    S1 --> S2["3. Buat Turnamen di Panel Admin<br/>(Pilih Cabor, Format Turnamen, Mode B&amp;C, Juara 3)"]
    S2 --> S3["4. Import Peserta 1-Klik dari Registrasi<br/>(Preview -> Auto-Pisah Kelas Sesuai Grade)"]
    S3 --> F{"Format Turnamen?"}
    F -->|"Liga (Full Round Robin)"| G1["Generate Jadwal Round Robin<br/>(Single / Double per Kelas)"]
    F -->|"Pool + Knockout"| G2["Generate Pool &amp; Jadwal Penyisihan<br/>(Seeded Snake Draft / Random) + Bagan Knockout"]
    F -->|"Knockout Langsung"| G3["Generate Bagan Knockout<br/>(Semua Peserta Kelas + BYE Otomatis)"]
    G1 --> S4["5. Input &amp; Validasi Skor Pertandingan<br/>(Per Set / Skor Langsung / WO)"]
    G2 --> S4
    G3 --> S4
    S4 --> S5["6. Engine Otomatis:<br/>Update Klasemen (H2H) &amp; Auto-Advance Knockout"]
    S5 --> O1["Publik Realtime:<br/>Leaderboard, Bagan &amp; Pool, Live &amp; History"]
    S5 --> O2["Cetak Laporan Klasemen (PDF / Print)"]
    S5 --> S6["7. Selesaikan Turnamen (Kunci Data &amp; Podium)"]
```

### 4.1. Alur Registrasi Peserta (Publik, Tanpa Login)
Menggantikan `iframe` `/registrasi/index.html` dengan komponen React native `RegistrationView.jsx`:
1. **Cari Karyawan**: ketik minimal 2 huruf → memanggil RPC `search_employees(query)` (hanya mengembalikan `id`, `name`, `department` agar data sensitif tidak terekspos).
2. **Pilih Cabang Olahraga & Grade**: data cabor & pilihan grade otomatis diambil dari tabel `sports` (grade: `A+`, `A`, `B`, `C`).
   - Jika peserta langsung memilih grade, checkbox cabor otomatis tercentang.
   - Validasi minimal 1 cabor wajib dipilih dan grade wajib diisi untuk tiap cabor yang dicentang.
3. **Perilaku Submit (Upsert seperti Odoo)**:
   - Memanggil RPC `submit_registration(employee_id, event_year, sports_grades, notes)`.
   - Jika karyawan tersebut **sudah memiliki registrasi aktif (`state != 'cancelled'`)** pada `event_year` yang sama → otomatis **memperbarui** pilihan cabor/grade (*upsert*, persis seperti override `create()` di `tournament_registration.py`), bukan membuat baris duplikat.
   - Default status langsung **`registered`** (atau opsional bisa diubah jadi `draft` bila panitia ingin verifikasi manual terlebih dahulu).
4. **Halaman Admin Registrasi (`/admin/registrations`)**:
   - Filter status (`draft`, `registered`, `cancelled`), filter cabor, filter grade, filter tahun/periode, pencarian nama.
   - Tombol aksi: **Register**, **Cancel**, **Kembalikan ke Draft**, **Arsipkan (`active=false`)**, dan **Edit Grade**.

### 4.2. Master Cabang Olahraga & Kelas (Seed Awal seperti `mini_cup_data.xml`)
Data default langsung dimasukkan lewat *seed script* saat setup Supabase:
- **Tenis Meja (`table_tennis`)**: `set_based`, `sets_to_win = 3` (Best of 5), `points_per_set = 11`, `use_deuce = true`, `deuce_min_diff = 2`, `max_point_cap = 0`, `win = 2`, `loss = 1`, `wo_loss = 0`.
  - Kelas default aktif: **Grade A+ & A** (`allowed_grades = {a_plus, a}`), **Grade B** (`{b}`), **Grade C** (`{c}`).
  - Kelas varian opsional (`default_in_tournament = false`): **Grade B & C** (`{b, c}`).
- Admin dapat menambah cabor lain kapan saja dari menu **Master Cabor** (contoh: *Badminton* Best of 3 / 21 / cap 30, *Voli* Best of 5 / 25, *Futsal* `score_based` 3/1/0 + `allow_draw = true`).

### 4.3. Pembuatan Turnamen & Lifecycle Status
Di halaman **Admin → Buat Turnamen**, alur form persis seperti `mini_cup.tournament`:
1. Isi **Nama Turnamen**, **Tanggal Mulai/Selesai**, **Lokasi/Venue**, dan **Cabang Olahraga**.
2. Seluruh aturan pertandingan (`sets_to_win`, `points_per_set`, `use_deuce`, `deuce_min_diff`, `max_point_cap`, `win_points`, `loss_points`, `forfeit_loss_points`, dll.) otomatis **disalin** dari `sports` dan dapat disesuaikan per turnamen.
3. Pilih **Mode Grade B & C** (untuk Tenis Meja / cabor yang punya opsi gabungan B & C):
   - **`separate`**: Pisah menjadi **Grade B** dan **Grade C** *(3 kelas: A+&A, B, C)*.
   - **`merged`**: Gabung menjadi **Grade B & C** *(2 kelas: A+&A, B&C)*.
   - Hanya bisa diubah selama **belum ada peserta terdaftar** di turnamen tersebut.
4. Pilih **Format Turnamen** (`league`, `pool_knockout`, atau `knockout_only`) — penjelasan detail di Bagian 4.5.
5. Pilih **Penentuan Juara 3** (`shared` = Juara 3 Bersama / 2 kalah Semifinal, atau `playoff` = Pertandingan Perebutan Juara 3).

**Hak aksi per status turnamen (sama persis seperti Odoo):**

| Aksi | `draft` | `ongoing` | `done` | `cancelled` |
|---|:---:|:---:|:---:|:---:|
| Ubah Cabor, Format & Aturan Set/Deuce | ✅ | 🔒 | 🔒 | 🔒 |
| Ubah Poin Klasemen (Menang/Kalah/WO) | ✅ | ✅ *(auto-recompute)* | ✅ *(auto-recompute)* | ✅ |
| Import / Tambah / Edit Peserta | ✅ | ✅ | 🔒 | 🔒 |
| Generate Pool / Bagan / Jadwal | ✅ | ✅ | ❌ | ❌ |
| Input Skor & Update Klasemen | ✅ | ✅ | ✅ *(menu Match)* | ❌ |
| Cetak Klasemen (PDF / Print) | ❌ | ✅ | ✅ | ❌ |
| Tampil di Halaman Publik | ✅ *(Persiapan)* | ✅ *(Berlangsung)* | ✅ *(Selesai)* | ❌ *(Disembunyikan)* |

### 4.4. Import Peserta 1-Klik dari Data Registrasi
Di dalam halaman detail Turnamen → tombol **`Import Peserta dari Registrasi`** (padanan `mini_cup.import.registration.wizard`):
1. Sistem membaca `registrations` (`state = 'registered'`, `active = true`, sesuai `registration_event_year` bila dipilih) yang memiliki `registration_sports.sport_id = tournament.sport_id`.
2. Modal menampilkan **ringkasan preview otomatis**:
   - *Total Ditemukan di Registrasi*
   - *Siap Diimport (Baru)*
   - *Sudah Terdaftar di Turnamen* *(otomatis dilewati agar tidak duplikat)*
   - *Belum Ada Grade / Kelas Tidak Cocok* *(opsi: lewati atau arahkan ke kelas default)*
3. Mapping otomatis berdasarkan `allowed_grades` pada kelas aktif turnamen:
   - `a_plus` & `a` → **Grade A+ & A**
   - `b` → **Grade B** *(atau **Grade B & C** jika `bc_division_mode = 'merged'`)*
   - `c` → **Grade C** *(atau **Grade B & C** jika `bc_division_mode = 'merged'`)*
4. Klik **`Import Peserta Sekarang`**:
   - Insert batch ke tabel `participants`.
   - Langsung membuat baris awal `standings` (`matches_played = 0`) untuk tiap peserta baru.
5. **Tambah Manual & Proteksi**:
   - Panitia tetap bisa tambah peserta manual (pilih dari registrasi atau langsung dari `employees` / input tim).
   - **Proteksi ketat**:
     - Karyawan yang sama tidak boleh masuk 2x di kelas yang sama (dijaga `UNIQUE INDEX`).
     - Peserta tidak boleh dipindahkan ke kelas/turnamen lain jika sudah memiliki pertandingan.
     - Peserta tidak boleh dipindahkan dari pool jika sudah memiliki match `done` di pool tersebut.
     - Pertandingan antar peserta berbeda kelas otomatis ditolak.

### 4.5. Jenis Turnamen yang Dapat Dipilih & Generator Otomatis

| Jenis Turnamen (`tournament_format`) | Kapan Dipakai | Generator yang Tersedia | Perilaku Klasemen & Juara |
|---|---|---|---|
| **1. Liga (`league`)** — *Full Round Robin* | Peserta per kelas tidak terlalu banyak (mis. 4–12 orang) dan semua ingin saling bertemu | **Generate Jadwal Round Robin** (pilih `Single` atau `Double` Round Robin per kelas) | 1 tabel klasemen penuh per kelas; juara ditentukan dari peringkat 1–3 akhir |
| **2. Penyisihan Pool + Knockout (`pool_knockout`)** *(Default)* | Peserta banyak (mis. 12–48+ orang) seperti format BCM Cup | **Generate Pool & Jadwal** + **Generate Bagan Knockout** | Klasemen dihitung terpisah **per Pool** (hanya `stage='group'`); juara/top-2 tiap pool lolos ke bagan gugur → Final & Podium |
| **3. Knockout Langsung (`knockout_only`)** | Waktu terbatas / langsung sistem gugur tanpa fase grup | **Generate Bagan Knockout** (`all_participants`) | Tidak memakai tabel klasemen grup; langsung menampilkan tab **Bagan & Pool** dan podium Juara 1, 2, 3 |

#### A. Detail Generator Pool & Jadwal Penyisihan (`pool_knockout`)
- **Input modal**:
  - Pilih kelas tertentu atau semua kelas aktif.
  - Metode pembagian: **`by_size`** *(target peserta per pool, default `3` atau `4`)* atau **`by_count`** *(jumlah pool tetap, misal `4`, `8`, `16`)*.
  - Jumlah lolos per pool (`qualifiers_per_pool`): **`1`** *(Juara Pool saja)* atau **`2`** *(Juara & Runner-up)*.
  - Distribusi peserta:
    - **`seeded` (Snake Draft — default)**: urutkan `A+ → A → B → C` (acak di dalam grade yang sama), lalu bagi pola ular (`P1..PN`, lalu `PN..P1`) agar pemain unggulan tidak menumpuk di satu pool.
    - **`random`**: acak bebas.
  - Opsional: daftar nama meja (dipisah koma, mis. `Meja 1, Meja 2, Meja 3`), waktu mulai pool, dan interval menit antar gelombang pool.
  - Opsi centang: **Langsung Generate Jadwal Round Robin per Pool** & **Reset Pool Lama** *(ditolak otomatis jika sudah ada match `done` di fase grup kelas tersebut)*.
- **Output**:
  - Separuh pool pertama otomatis diberi `bracket_side = 'left'`, separuh kedua `'right'`.
  - Seluruh peserta kelas mendapat `pool_id` dan seluruh jadwal Round Robin per pool terbuat.

#### B. Detail Generator Bagan Knockout (`pool_knockout` & `knockout_only`)
- **Input modal** *(1 kelas per bagan)*:
  - `source_mode`:
    - **`from_pools_now`**: ambil langsung peringkat 1 (atau 1–2) dari klasemen Pool saat ini.
    - **`from_pools_skeleton`**: buat **kerangka bagan TBD dulu** (`"Juara Pool 1"`, `"Juara Pool 2"`, dst.); begitu pool selesai, tinggal klik **`Sync Lolos Pool ke Bagan`**.
    - **`all_participants`**: semua peserta aktif di kelas (untuk `knockout_only`, dengan opsi acak posisi).
  - Pairing saat lolos dari pool:
    - `qualifiers_per_pool = 1`: Pool 1 vs Pool 2, Pool 3 vs Pool 4, dst.
    - `qualifiers_per_pool = 2`: **Cross-seeding** (Juara Pool 1 vs Runner-up Pool 2 di sisi kiri; Juara Pool 2 vs Runner-up Pool 1 di sisi kanan) agar sesama pool baru bisa bertemu di Final. Jika jumlah pool ganjil, gunakan *cyclic cross-pairing*.
  - Penentuan Juara 3: `shared` (Juara 3 Bersama) atau `playoff` (match Perebutan Juara 3).
- **Ukuran Bagan & BYE**:
  - `bracket_size` = pangkat 2 terkecil ≥ jumlah slot (`2, 4, 8, 16, 32`).
  - Slot BYE disebar seimbang di sisi kiri & kanan (dijamin tidak ada `BYE vs BYE`).
  - Match BYE langsung otomatis berstatus `done` dan meloloskan peserta ke babak berikutnya.
- **Auto-Progression & Rollback Aman**:
  - Saat match Knockout diselesaikan (`done`), **RPC atomik** otomatis mengisi `winner_id` ke `next_match_id` (`participant_a_id` atau `participant_b_id`), serta `loser_id` ke `loser_next_match_id` (bila `playoff`).
  - Saat match Knockout di-reset ke `draft`: jika `next_match_id` sudah `done`, tampilkan peringatan agar babak berikutnya di-reset dulu; jika belum `done`, slot peserta lama di babak berikutnya otomatis dikosongkan.

### 4.6. Input Skor & Validasi Aturan (Sama Persis Seperti Odoo)

State machine pertandingan: `draft` (Terjadwal) → `in_progress` (Berlangsung) → `done` (Selesai), plus `cancelled` (Dibatalkan) dan tombol **Kembalikan ke Draft** untuk koreksi skor.

1. Klik **Mulai Pertandingan**: untuk `set_based`, otomatis menyiapkan Set 1 sampai `sets_to_win` (misal Set 1–3 untuk Best of 5); tombol **Tambah Set** untuk Set 4 / Set 5.
2. Input skor per set → fungsi `evaluateSetScore()` memberi umpan balik *real-time* di UI (**Valid**, **Valid (Deuce/Jus)**, atau pesan error spesifik):
   - Tenis Meja default (Best of 5, 11 poin, Deuce selisih 2, tanpa batas atas):
     - Valid: `11-0`, `11-9`, `12-10`, `18-16`.
     - Ditolak: `10-10`, `11-10`, `12-8`, `10-8`, `0-0`, atau skor negatif.
     - Hasil akhir match valid: `3-0`, `3-1`, `3-2` (dan kebalikannya). Ditolak jika belum mencapai 3 set menang atau ada set tambahan setelah salah satu sudah menang 3 set.
   - Badminton contoh (Best of 3, 21 poin, Deuce selisih 2, `max_point_cap = 30`): `30-29` valid, `31-29` ditolak.
   - `score_based` (Futsal/Basket): input `direct_score_a` & `direct_score_b` (validasi seri sesuai `allow_draw`).
3. **Walkover (WO)**: centang **Menang WO** → pilih pemenang (`a`/`b`). Untuk `set_based`, otomatis skor `sets_to_win - 0` dan poin `(sets_to_win * points_per_set) - 0`; pihak kalah mendapat `forfeit_loss_points` (`0`).
4. Klik **Selesai & Update Klasemen** → memanggil RPC `complete_match(match_id)` yang melakukan validasi ulang di sisi database, mengunci hasil, menjalankan auto-progression knockout (jika `stage = 'knockout'`), dan memanggil `recompute_standings` (jika `stage = 'group'`).

### 4.7. Perhitungan Klasemen & Tiebreaker Head-to-Head
Dijalankan di **SQL Function / RPC** (atau shared TypeScript/JS engine + sinkron transaksi ke DB) agar 100% konsisten dengan Odoo:
- **Hanya menghitung pertandingan `stage = 'group'` dengan `state = 'done'`** (match Knockout tidak mencampuri poin Pool).
- Jika turnamen punya pool pada kelas tersebut → ranking (`1, 2, 3...`) dan **Head-to-Head** dihitung terpisah **per Pool**, dan `is_qualified = true` untuk rank `1..pool.qualifiers_count` yang sudah bermain.
- Jika format Liga (tanpa pool) → ranking dihitung per `(tournament_id, division_id)`.
- **Urutan tiebreaker peringkat**:
  1. Total **Poin Klasemen** *(tertinggi)*
  2. **Mini-table Head-to-Head** antar peserta dengan Poin Klasemen sama: Poin H2H → Selisih Set H2H → Rasio Set H2H → Selisih Poin H2H → Rasio Poin H2H
  3. Total **Menang** keseluruhan
  4. **Selisih Set** & **Rasio Set** keseluruhan
  5. **Selisih Poin** & **Rasio Poin** keseluruhan
  6. Total **Poin Masuk (`Poin +`)** keseluruhan → urutan alfabet nama *(fallback deterministik)*

### 4.8. Publikasi Live & Realtime
- Halaman publik (`Leaderboard`, `Bagan & Pool`, `Live & History`, dan modal detail match) tetap mempertahankan tampilan yang sudah ada sekarang di `mini_cup_fe` + tombol filter kelas, pencarian riwayat pemain, dan share link `?match=<id>`.
- **Upgrade dari polling ke Supabase Realtime**: subscribe ke perubahan tabel `matches` dan `standings` (filter `tournament_id`) sehingga skor & klasemen langsung ter-update di semua perangkat penonton. Tetap sediakan tombol *Refresh Manual*.
- **Cetak Laporan Klasemen (PDF)**: tombol **Cetak / Export PDF** di halaman Admin Turnamen memakai *print stylesheet* CSS khusus (`window.print()`) yang rapi per kelas/pool + Podium (tanpa perlu server report terpisah).

---

## 5. Keamanan, Role & Row Level Security (RLS)

Menggantikan `ir.model.access.csv` + `mini_cup_security.xml` Odoo dan menghilangkan hardcode credential di frontend.

| Tabel / Aksi | Pengunjung Publik (`anon`) | Panitia / Wasit (`committee`) | Admin / Manager (`admin`) |
|---|:---:|:---:|:---:|
| `sports`, `divisions` | Read | Read | Full CRUD |
| `employees` | Via RPC `search_employees` *(tanpa data sensitif)* | Read | Full CRUD |
| `registrations`, `registration_sports` | Submit/Upsert via RPC `submit_registration` | Read, Update status | Full CRUD |
| `tournaments`, `tournament_divisions` | Read *(selain `cancelled`)* | Read, Create, Update | Full CRUD |
| `pools`, `participants` | Read | Read, Create, Update | Full CRUD |
| `matches`, `match_sets` | Read | Read, Create, Update *(+ `match_sets` Full)* | Full CRUD |
| `standings` | Read | Read *(auto-sync via RPC)* | Full CRUD |
| `user_profiles` | ❌ | Read milik sendiri | Full CRUD |

**Catatan keamanan penting:**
- Semua perubahan penting (selesai match, reset match, import peserta massal, reset pool/bagan) dibungkus dalam **PostgreSQL RPC transaksional** agar tidak mungkin terjadi kondisi setengah jadi (misal match `done` tapi klasemen gagal update atau pemenang gagal maju ke babak berikutnya).
- Validasi skor tetap dijalankan di **client** (untuk UX real-time) **dan** di **server/RPC** (untuk integritas data).
- Variabel `.env` di frontend hanya berisi **`VITE_SUPABASE_URL`** dan **`VITE_SUPABASE_ANON_KEY`** (tidak pernah menaruh `service_role` key di React!).

---

## 6. Rancangan Struktur Halaman & Folder `mini_cup_fe`

### Peta Rute Website (gunakan `react-router-dom`)

| URL | Akses | Fungsi |
|---|---|---|
| `/` | Publik | Live Center (Leaderboard, Bagan & Pool, Live & History — tetap mendukung `?sport=`, `?tab=`, `?division=`, `?match=`) |
| `/registrasi` | Publik | Form Registrasi native React (pengganti `iframe`) |
| `/login` | Publik | Halaman login Panitia / Admin (Supabase Auth) |
| `/admin` | `committee` / `admin` | Dashboard ringkasan (jumlah registrasi, turnamen aktif, match live/belum selesai) |
| `/admin/registrations` | `committee` / `admin` | Daftar & verifikasi registrasi peserta (filter cabor, grade, status, export CSV) |
| `/admin/tournaments` | `committee` / `admin` | Daftar turnamen & tombol **Buat Turnamen Baru** |
| `/admin/tournaments/:id` | `committee` / `admin` | Workspace Turnamen dengan tab: **Ringkasan & Aturan**, **Peserta (+ Import 1-Klik)**, **Pool**, **Bagan Knockout**, **Pertandingan**, **Klasemen & Cetak PDF** |
| `/admin/matches` | `committee` / `admin` | Antrean & panel input skor wasit (ramah layar HP/tablet di pinggir lapangan!) |
| `/admin/sports` | `admin` | Master Cabang Olahraga & aturan default |
| `/admin/divisions` | `admin` | Master Kelas / Grade & konfigurasi `allowed_grades` |
| `/admin/employees` | `admin` | Master Karyawan + **Import CSV/Excel** |

### Struktur Folder Target di `mini_cup_fe/src/`

```text
src/
├── lib/
│   └── supabaseClient.js          # Inisialisasi Supabase client
├── contexts/
│   └── AuthContext.jsx            # State login, role (admin/committee), guard route
├── services/
│   ├── publicService.js           # Query publik: sports, tournaments, standings, bracket, matches
│   ├── registrationService.js     # searchEmployees RPC, submitRegistration RPC, admin CRUD
│   ├── tournamentService.js       # CRUD turnamen, import peserta, ubah status
│   ├── scheduleService.js         # Generator Round Robin, Pool (Snake Draft), Bagan Knockout & Sync
│   ├── matchService.js            # Mulai match, simpan set, completeMatch / resetMatch RPC
│   └── masterService.js           # CRUD sports, divisions, employees (+ import CSV)
├── utils/
│   ├── formatters.js              # (existing) Formatter tampilan
│   ├── scoringEngine.js           # Logika evaluateSetScore & WO (mirror dari Odoo mini_cup_sport.py)
│   ├── scheduleEngine.js          # Algoritma Round Robin, Snake Draft Pool, Bracket Size & BYE
│   └── standingsEngine.js         # Referensi/unit-test tiebreaker Head-to-Head
├── components/
│   ├── (existing public UI: HeroHeader, LeaderboardView, BracketView, MatchesView, MatchDetailModal, GradeBadge)
│   ├── RegistrationView.jsx       # Refactored: form React native (tanpa iframe)
│   └── admin/
│       ├── AdminLayout.jsx
│       ├── TournamentFormModal.jsx
│       ├── ImportRegistrationModal.jsx
│       ├── GeneratePoolModal.jsx
│       ├── GenerateKnockoutModal.jsx
│       ├── GenerateRoundRobinModal.jsx
│       ├── MatchScorePanel.jsx    # UI input skor per set real-time + tombol WO + validasi Deuce
│       └── StandingsPrintView.jsx # Tampilan cetak PDF / print-friendly
└── pages/
    ├── PublicCenterPage.jsx
    ├── LoginPage.jsx
    └── admin/
        ├── DashboardPage.jsx
        ├── RegistrationsPage.jsx
        ├── TournamentsPage.jsx
        ├── TournamentDetailPage.jsx
        ├── MatchesRefereePage.jsx
        ├── SportsPage.jsx
        ├── DivisionsPage.jsx
        └── EmployeesPage.jsx
```

**Dependensi tambahan yang disarankan di `package.json`:**
- `@supabase/supabase-js` — SDK resmi Supabase.
- `react-router-dom` — Routing halaman publik & panel `/admin/*`.
- *(Opsional)* `papaparse` atau `xlsx` — Untuk import daftar karyawan dari file CSV/Excel di menu `/admin/employees`.

---

## 7. Strategi Migrasi Data dari Odoo ke Supabase

1. **Master `sports` & `divisions`**: cukup jalankan `supabase/seed.sql` (sudah berisi default Tenis Meja + kelas `A_PLUS_A`, `B`, `C`, `B_C`).
2. **Data Karyawan (`hr.employee` → `employees`)**:
   - Export dari Odoo (`Employees` → Export CSV kolom `id/barcode`, `name`, `department_id/name`, `gender`, `active`).
   - Import lewat fitur **Import CSV** di `/admin/employees` atau langsung via SQL Editor / Table Editor Supabase.
3. **Data Registrasi Aktif (`tournament.registration` → `registrations` + `registration_sports`)** *(jika periode berjalan sudah ada pendaftar)*:
   - Export CSV dari Odoo (`employee`, `tenis_meja`, `grade_tenis_meja`, `badminton`, `grade_badminton`, `futsal`, `grade_futsal`, `state`, `registration_date`).
   - Jalankan skrip migrasi satu kali untuk memetakan nama/kode karyawan ke `employees.id` dan mengisi `registrations` + `registration_sports`.
4. **Data Histori Turnamen** *(opsional)*: jika turnamen lama perlu tampil sebagai arsip, export `participants`, `pools`, `matches`, `match_sets`, `standings`; jika mulai bersih untuk turnamen baru, cukup mulai dari data registrasi.
5. **Pembersihan file lama** *(setelah migrasi tervalidasi)*:
   - Hapus `public/registrasi/` (terutama `api.js` yang mengandung kredensial Odoo) dan `src/components/Web Form Regis PTM DGV/`.
   - Pertahankan `demoData.js` sebagai *fallback* mode demo (`?demo=1`) jika tetap ingin dipakai untuk presentasi tanpa koneksi DB.

---

## 8. Roadmap Implementasi Bertahap

| Fase | Fokus Pekerjaan | Deliverable Utama |
|---|---|---|
| **Fase 0 — Setup Supabase & Repo** | Buat project Supabase (Cloud / self-hosted), setup `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), install `@supabase/supabase-js` & `react-router-dom` | `supabase/migrations/001_schema.sql`, `supabase/seed.sql`, `src/lib/supabaseClient.js` |
| **Fase 1 — Auth, RLS & RPC Inti** | Buat kebijakan RLS untuk semua tabel, setup akun `admin` & `committee`, tulis SQL Functions/RPC (`search_employees`, `submit_registration`, `import_participants`, `recompute_standings`, `complete_match`, `reset_match`) | `supabase/migrations/002_rls_and_rpc.sql`, `AuthContext.jsx`, `LoginPage.jsx` |
| **Fase 2 — Migrasi Registrasi & Master** | Bangun `RegistrationView.jsx` native (ganti iframe) + halaman admin Master Karyawan (termasuk import CSV), Cabor, Kelas, dan Daftar Registrasi | `RegistrationsPage.jsx`, `EmployeesPage.jsx`, `SportsPage.jsx`, `DivisionsPage.jsx` |
| **Fase 3 — Admin Turnamen & Import 1-Klik** | Form buat turnamen (format, mode B&C, juara 3, rule snapshot), lifecycle status, tambah peserta manual, dan modal **Import Peserta dari Registrasi** dengan preview ringkasan | `TournamentsPage.jsx`, `TournamentDetailPage.jsx`, `ImportRegistrationModal.jsx` |
| **Fase 4 — Generator Jadwal, Pool & Knockout** | Implementasi `scheduleEngine.js` & modal: **Generate Round Robin**, **Generate Pool & Jadwal** (Snake Draft / Random + meja + waktu), **Generate Bagan Knockout** (BYE, cross-seeding, skeleton TBD + tombol Sync) | `GenerateRoundRobinModal.jsx`, `GeneratePoolModal.jsx`, `GenerateKnockoutModal.jsx` |
| **Fase 5 — Scoring Engine, Wasit UI & Cetak PDF** | Porting `evaluateSetScore()` ke `scoringEngine.js`, bangun panel input skor real-time (mobile-friendly) + WO + Deuce + reset aman + `StandingsPrintView.jsx` | `scoringEngine.js`, `MatchScorePanel.jsx`, `MatchesRefereePage.jsx`, `StandingsPrintView.jsx` |
| **Fase 6 — Sambung Halaman Publik, Realtime & Cleanup** | Ganti `minicupApi.js` (fetch Odoo) ke `publicService.js` (Supabase) dengan format data kompatibel agar `LeaderboardView`, `BracketView`, dan `MatchesView` tetap jalan mulus, aktifkan Supabase Realtime, uji menyeluruh, deploy, lalu hapus file registrasi Odoo lama | `publicService.js`, Realtime hooks, update `README.md`, cleanup `public/registrasi/` |

---

## 9. Checklist Pengujian Wajib Sebelum Go-Live

- [ ] **Registrasi publik**: cari karyawan, pilih cabor & grade, submit ulang karyawan yang sama meng-update data (tidak duplikat), tidak ada error jika belum login.
- [ ] **Keamanan**: `anon` tidak bisa mengubah turnamen, skor, atau membaca seluruh data karyawan secara bebas; tidak ada password/service key di source code frontend.
- [ ] **Mode B & C**: `separate` memisahkan Grade B & Grade C; `merged` menggabungkan keduanya ke kelas `Grade B & C`; mode terkunci setelah ada peserta.
- [ ] **Import 1-Klik**: peserta duplikat otomatis dilewati, grade otomatis masuk kelas yang sesuai, baris klasemen awal terbentuk.
- [ ] **Liga (Round Robin)**: Single & Double tidak membuat pasangan duplikat, semua match berada dalam kelas yang sama.
- [ ] **Pool + Knockout**: Snake Draft menyebar Grade `A+`; klasemen pool terpisah dan tidak tercampur match Knockout; *cross-seeding* untuk lolos 2 per pool berjalan benar; BYE tersebar seimbang tanpa `BYE vs BYE`.
- [ ] **Auto-Progression & Rollback**: pemenang Knockout otomatis masuk babak berikutnya; kalah Semifinal masuk Perebutan Juara 3 (jika `playoff`); reset match terblokir jika babak berikutnya sudah `done`.
- [ ] **Validasi Skor Tenis Meja**: `11-9` & `12-10` valid, `10-10` / `11-10` / `12-8` ditolak, `3-0`/`3-1`/`3-2` diterima, WO otomatis `3-0` (`33-0`) dan poin kalah WO `0`.
- [ ] **Tiebreaker Klasemen**: kasus poin sama diselesaikan oleh mini-table Head-to-Head → Menang → Selisih/Rasio Set → Selisih/Rasio Poin.
- [ ] **Realtime**: update skor dari panel wasit langsung memperbarui halaman publik di tab/perangkat lain.

---

## 10. Keputusan yang Perlu Dikonfirmasi Sebelum Mulai Coding

Silakan konfirmasi 4 hal berikut agar implementasi bisa langsung disesuaikan:

1. **Hosting Supabase**: memakai **Supabase Cloud** *(gratis untuk skala internal, cepat setup)* atau **Supabase self-hosted di Docker**?
2. **Sumber data karyawan**: cukup **Import CSV/Excel** sekali dari Odoo ke tabel `employees`, atau ingin juga tombol **sinkronisasi API satu arah** selama masa transisi?
3. **Verifikasi registrasi**: saat peserta submit form publik, langsung berstatus **`registered`** *(sama seperti form sekarang)* atau masuk **`draft`** dulu untuk di-approve panitia?
4. **Identitas di form registrasi**: cukup **cari & pilih nama karyawan** seperti sekarang, atau ingin ditambah field konfirmasi (misalnya **NIK / nomor pegawai**) untuk mencegah salah pilih nama?
