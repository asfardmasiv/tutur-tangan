# Tutur Tangan — Platform Belajar BISINDO Ramah Kesehatan Digital & Mental 🌿

**Tutur Tangan** adalah aplikasi web pembelajaran **Bahasa Isyarat Indonesia (BISINDO)** interaktif berbasis visi komputer lokal (*100% client-side AI*) yang memadukan komunikasi inklusif dengan prinsip **Mindful Digital Wellness** (belajar tanpa *burnout*, ramah mata, tangan, dan kesehatan mental).

🌐 **Live Demo:** https://isyaratku-theta.vercel.app

---

## ✨ Fitur Utama

- **Kurikulum Lengkap 26 Abjad BISINDO A–Z (Unit 1–7)** (`/` & `/lesson/:id`)
  - Mencakup isyarat **1 tangan**, **2 tangan khas BISINDO**, hingga **pelacakan gerak dinamis di udara (`J` & `Z`)**.
  - Menggabungkan kuis visual interaktif dan praktik kamera *realtime*.
- **AI Kamera 100% Lokal & Responsif** (`/practice`)
  - Menggunakan **MediaPipe HandLandmarker** (`21 titik` per tangan, hingga 2 tangan sekaligus) langsung di *browser* tanpa mengirim rekaman video ke *server*.
  - Bingkai kamera adaptif: `16:9` di Desktop dan potret `3:4` di perangkat Mobile.
  - Dilengkapi **Rekomendasi Cerdas**, **Tantangan Kilat 3 Huruf**, dan **Pemanasan Bebas A–Z**.
- **Live Suara — Terjemahan Isyarat ke Suara Bahasa Indonesia** (`/translate`)
  - Merangkai huruf isyarat `A–Z` secara *realtime* dengan mekanisme *hold-to-type* anti-gagap, *chip* saran kata cepat Bahasa Indonesia, dan *Text-to-Speech* (`id-ID`) natural.
- **Mindful Mini Game: Kartu Memori Isyarat** (`/minigame`)
  - Permainan mencocokkan kartu gambar isyarat tangan dengan hurufnya (`Mode Tenang 4 Pasang` & `Mode Fokus 6 Pasang`) tanpa batas waktu maupun penalti nyawa untuk jeda bebas lelah kamera (`+10 XP Mindful Play`).
- **Ekosistem Anti-Burnout & Kesehatan Digital** (`/profile` & *Header*)
  - **Mood Check-in & Mode Santai**: Memilih kondisi *Lelah* otomatis memangkas target harian menjadi 1 sesi singkat dengan afirmasi positif.
  - **Jeda Digital 20 Detik (Aturan 20–20–20)** & **Pojok Relaksasi (Latihan Napas Kotak 4-4-4-4)**.
  - **Pengingat Batas Layar Sehat**, **Jurnal Ketenangan**, **2 Hari Istirahat/Minggu** (menjaga *streak* aman tanpa rasa bersalah), serta **Milestone Pangkat** (*Baru Nyemplung* hingga *Sepuh Tutur Tangan*).
- **Kamus Visual BISINDO A–Z** (`/guide`)
  - Panduan ilustrasi SVG lengkap untuk 26 huruf beserta petunjuk posisi jari dan label `1 Tangan` / `2 Tangan` / `Gerak`.

---

## 🛠️ Teknologi

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Computer Vision & Audio:** `@mediapipe/tasks-vision` (WebAssembly/WebGL), Web Speech API (`speechSynthesis`), Web Audio API
- **Backend & Auth:** Supabase (PostgreSQL + Row Level Security + Supabase Auth) dengan *fallback* **Mode Demo Instan** berbasis penyimpanan lokal
- **Demo Video Showcase (`demo-video/`):** Remotion (`1920×1080`, `60fps`, *kinetic typography* + audio sintetis lembut)

---

## 🚀 Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

### Konfigurasi Supabase (Opsional)
1. Buat proyek di [Supabase](https://supabase.com) dan jalankan skrip SQL di `supabase/schema.sql` melalui **SQL Editor**.
2. Salin `.env.example` menjadi `.env`, lalu isi:
   ```env
   VITE_SUPABASE_URL=https://project-anda.supabase.co
   VITE_SUPABASE_ANON_KEY=anon-key-anda
   ```
   *(Jika `.env` dikosongkan, aplikasi tetap dapat dijalankan penuh menggunakan Mode Demo Lokal).*

### Render Video Demo (Opsional)
```bash
npm install --prefix demo-video
npm run render --prefix demo-video
```
