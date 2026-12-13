# KasFlow — Pencatatan Keuangan & Hutang/Piutang Hybrid

Aplikasi web **full-stack mobile-first** (100% Free Tier) untuk mencatat arus kas harian serta manajemen hutang/piutang dengan arsitektur hybrid:
- **PostgreSQL (Supabase)** sebagai database utama yang cepat & aman dengan Row Level Security (RLS).
- **Google Sheets (Apps Script Webhook)** sebagai sinkronisasi laporan real-time otomatis.
- **Next.js App Router + Tailwind CSS + Lucide Icons + Recharts** dengan container mobile-first (`max-w-[480px]`) dan bottom-tab navigation + center Floating Action Button (`+`).

---

## 1. Setup Database di Supabase (Free Tier)

1. Buat proyek baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** → **New Query**.
3. Salin seluruh isi file `supabase/schema.sql`, lalu klik **Run**.
   - Script ini membuat tabel `transactions`, `debts`, `debt_payments`, index performa, trigger otomatis `recalculate_debt_balance` untuk cicilan, serta kebijakan **Row Level Security (RLS)** di semua tabel.
4. (Opsional untuk pengembangan cepat) Buka **Authentication → Providers → Email** jika ingin menonaktifkan konfirmasi email saat testing.
5. Buka **Project Settings → API**, lalu catat:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public key` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

---

## 2. Setup Google Sheets Real-Time Sync (Free Tier)

1. Buat Google Sheets baru di Google Drive (misal: `Laporan Keuangan KasFlow`).
2. Klik **Extensions → Apps Script**.
3. Hapus kode default, salin seluruh isi file `google-apps-script/Code.gs`, lalu simpan.
4. (Opsional) Isi konstanta `WEBHOOK_SECRET` dengan string rahasia acak.
5. Klik **Deploy → New deployment** → pilih tipe **Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
6. Klik **Deploy**, berikan izin akses, lalu salin **Web App URL** (`https://script.google.com/macros/s/.../exec`) ke `GOOGLE_SHEETS_WEBHOOK_URL`.

---

## 3. Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env.local` dan isi variabel yang diperlukan:
   ```bash
   cp .env.example .env.local
   ```
2. Install dependensi dan jalankan server development:
   ```bash
   npm install
   npm run dev
   ```
3. Buka [http://localhost:3000](http://localhost:3000).

---

## 4. Deployment ke Vercel (Free Tier)

1. Push repositori ini ke GitHub/GitLab/Bitbucket.
2. Buka [Vercel Dashboard](https://vercel.com/new) → **Import Project** → pilih repositori ini.
3. Di bagian **Environment Variables**, tambahkan:
   | Nama Variabel | Nilai |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase Anda |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key Supabase Anda |
   | `GOOGLE_SHEETS_WEBHOOK_URL` | Web App URL dari Google Apps Script |
   | `GOOGLE_SHEETS_WEBHOOK_SECRET` | *(Opsional)* Harus sama dengan `WEBHOOK_SECRET` di `Code.gs` |
4. Klik **Deploy**. Dalam ~1 menit, aplikasi siap diakses dari HP maupun desktop!
