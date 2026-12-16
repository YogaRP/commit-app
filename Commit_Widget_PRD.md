# Commit — PRD: Home Screen Widget Streak

**Versi dokumen:** 1.0 (draft)
**Platform:** Android (sesuai MVP)
**Status:** Implementasi MVP dalam kode; validasi perangkat masih diperlukan
**Referensi:** `Commit_Project_Summary.md` (aturan streak, tema dark-only, local-first)
**Pratinjau desain:** `widget-design-preview.png`

---

## 1. Ringkasan

Pengguna bisa menaruh widget di home screen untuk melihat sekilas apakah sebuah streak **sudah terselamatkan hari ini atau belum**, tanpa membuka app. Satu widget mewakili **satu streak**: satu kegiatan (Individual) atau satu grup (Together). Dari layar Activities dan Groups, pengguna memilih **"Add to widget"** pada item yang diinginkan.

Contoh: pengguna punya 3 kegiatan dan 2 grup, lalu bisa memasang hingga 5 widget, masing-masing untuk satu item.

## 2. Tujuan dan non-tujuan

**Tujuan**
- Memberi pengingat visual pasif: api **nyala** jika streak aman hari ini, **padam** jika belum.
- Menampilkan angka streak saat ini.
- Menjaga aturan streak yang sama persis dengan di dalam app (tidak ada logika streak kedua).

**Non-tujuan (MVP widget)**
- Mencentang kegiatan dari widget (selaras dengan keputusan produk: penyelesaian hanya di dalam app).
- Statistik lanjutan, riwayat, atau kalender di widget.
- Widget untuk iOS atau light mode.
- Widget yang bisa dipilih item-nya saat pemasangan (lihat bagian 9, risiko R1).

## 3. User stories

1. Sebagai pengguna, saya ingin melihat dari home screen apakah api streak "Japanese learning" masih menyala hari ini.
2. Sebagai pengguna, saya ingin menambah kegiatan atau grup ke widget langsung dari daftar Activities atau Groups.
3. Sebagai pengguna, saya ingin punya beberapa widget sekaligus untuk streak yang berbeda.
4. Sebagai pengguna, saya ingin widget tidak menyesatkan: hari libur tidak dianggap putus, dan data kemarin tidak tampil seolah data hari ini.
5. Sebagai pengguna, saya ingin menekan widget untuk membuka app langsung ke item terkait.

## 4. Status widget

Status dihitung dari aturan streak di dokumen proyek (bagian 4.5 dan 4.6): hari tidak terjadwal tidak memutus streak.

| Status | Kondisi | Api | Teks status |
|---|---|---|---|
| `done` | Hari ini terjadwal dan sudah selesai (grup: **semua** anggota selesai) | Nyala (oranye) | "Selesai hari ini" |
| `pending` | Hari ini terjadwal, belum selesai | Padam | "Belum selesai" (grup: "N/M selesai") |
| `rest` | Hari ini tidak terjadwal, streak masih aman | Padam redup, nuansa mint | "Hari libur · aman" |
| `broken` | Streak saat ini 0 | Padam | "Mulai lagi hari ini" |

Catatan:
- Grup memakai jadwal evaluasi grup (otomatis atau custom), bukan jadwal tiap anggota.
- Jika streak 0 tetapi hari ini terjadwal dan sudah selesai, statusnya `done` dengan angka 1.
- Item yang dinonaktifkan atau diarsipkan tidak boleh menampilkan streak aktif (lihat bagian 7).

## 5. Spesifikasi desain

Lihat `widget-design-preview.png`. Warna mengikuti branding.

| Elemen | Nilai |
|---|---|
| Latar widget | `#151718`, sudut membulat besar |
| Nama item | Putih `#F4F6F5`, 13 sp tebal, di baris paling atas, satu baris, dipotong dengan elipsis |
| Api nyala | Emoji 🔥 (oranye `#F9A649` untuk glyph) |
| Api padam | Abu `#7C8184` |
| Api libur | Abu kehijauan `#5C6663` |
| Angka streak | Putih, besar dan tebal (28–34 sp), satuan "hari" kecil di bawahnya |
| Pil status (selesai) | Latar mint `#DDF6E9`, teks hijau gelap `#0B3223`, diawali "✓" |
| Pil status (belum / putus) | Latar `#303436`, teks putih `#F4F6F5` |
| Pil status (libur) | Latar `#262A2C`, teks abu `#AEB4B6` |
| Pil status (kosong / data lama) | Latar `#232628`, teks abu `#8B9092` |

**Ukuran**
- **2x2 (Compact, default):** susunan vertikal mengikuti desain: nama di atas, api + angka streak di tengah, pil status di bawah. Cocok untuk judul pendek (≤ 13 karakter termasuk label "GRUP · "), sehingga dua widget dapat berdampingan dan beberapa widget muat dalam satu layar.
- **4x2 (Wide):** untuk judul panjang dan grup, di sisi kanan tampil daftar anggota dengan penanda selesai (✓) atau belum (○); pil status tetap di bawah.
- **Pemilihan otomatis:** saat item ditambahkan, app menghitung panjang judul (`widgetTitle(name, kind)`). Jika melebihi 13 karakter, app meminta Android memasang varian `Wide`; jika tidak, varian Compact. Aturan ini juga ditampilkan di Settings per slot. Ukuran widget yang sudah terpasang **tidak dapat diubah dari kode** (Android hanya menyediakan `colorScheme`), jadi untuk berpindah varian pengguna melepas lalu menambahkan ulang widget.
- Grup diberi label kecil "GRUP" di depan nama agar mudah dibedakan; karena label itu ikut dihitung, hampir semua grup memakai varian Wide.

**Ikon api**
- Ikon api disiapkan sebagai aset gambar (nyala, padam, libur). Untuk prototipe boleh memakai emoji teks terlebih dahulu.

## 6. Alur pengguna

**Menambah ke widget**
1. Di Activities atau Groups, pengguna membuka menu item lalu memilih **"Add to widget"**.
2. App menetapkan item ke **slot widget** yang kosong (lihat bagian 8), memilih varian dari panjang judul, lalu meminta Android memasangnya. Jika pin tidak didukung, app menampilkan petunjuk singkat: "Tekan lama home screen → Widgets → Commit → pilih *Commit Streak N (2x2)*" atau "*Commit Streak N Wide (4x2)*".
3. Pengguna menambahkan widget dengan nama slot tersebut. Widget menampilkan item yang dipilih.

**Melepas dari widget**
- Saat sudah dipasang, menu item menampilkan status informatif **"Already on home screen"**. Pengguna menghapus widget dari launcher; daftar Widget di Settings tetap dapat melepas konten dari slot.

**Mengelola**
- Pengaturan (Settings) memiliki daftar "Widget": slot, item yang terpasang, dan tombol lepas.

**Menekan widget**
- Membuka app ke detail item (deep link), atau ke Home jika deep link tidak tersedia.

## 7. Aturan dan edge case

| Situasi | Perilaku |
|---|---|
| Slot penuh | "Add to widget" menampilkan pesan bahwa slot habis dan menawarkan melepas item lain |
| Item diarsipkan atau dinonaktifkan | Slot dilepas otomatis, atau widget menampilkan "Item diarsipkan". Tentukan satu perilaku (usul: slot tetap, widget menampilkan "Diarsipkan", dilepas saat dipulihkan atau dihapus manual) |
| Item dipulihkan dari arsip | Slot yang sama kembali aktif jika belum dipakai item lain |
| Grup kehilangan anggota hingga kurang dari 2 | Perilaku mengikuti validasi grup di app, widget menampilkan status terakhir yang valid atau "Perlu diperbarui" |
| Widget dipasang tetapi slot kosong | Menampilkan "Belum ada item. Buka Commit untuk memilih." |
| App belum pernah dibuka setelah pemasangan | Menampilkan keadaan kosong |
| Ganti hari, app tidak dibuka | Data membawa `date`. Jika `date` bukan hari ini, tampilkan label tanggal data terakhir dan jangan menampilkan "Selesai hari ini" sebagai fakta hari ini (lihat R2) |
| Undo centang di dalam app | Widget diperbarui segera |
| Perubahan konfigurasi yang berlaku di tanggal efektif | Widget mengikuti hasil perhitungan streak di app, tanpa logika terpisah |

## 8. Spesifikasi teknis

### 8.1 Pendekatan: widget "slot"

Library resmi `expo-widgets` di Android **tidak mendukung konfigurasi per widget saat dipasang** (fitur itu hanya iOS) dan hanya punya `updateSnapshot`. Karena itu dipakai pendekatan slot:

- `app.json` mendeklarasikan **N slot logis** (implementasi awal **N = 8**), dengan nama tampilan "Commit Streak 1" … "Commit Streak 8".
- Setiap slot memiliki jenis widget 2x2 (`StreakSlotN`) dan 4x2 (`StreakSlotNWide`). Keduanya membaca item yang sama dari slot; ini diperlukan karena `WidgetEnvironment` Android SDK 58 tidak menyediakan ukuran widget untuk mengubah layout secara responsif.
- Saat "Add to widget", app memilih varian berdasarkan panjang judul (lihat bagian 5) lalu meminta Android pin varian tersebut (`requestPin(slot, wide)` di modul native lokal).
- Setiap slot dapat diisi satu item (Individual atau Group) lewat "Add to widget".
- Komponen widget yang sama dipakai semua jenis slot (props berbeda).

```json
["expo-widgets", {
  "enableAndroid": true,
  "widgets": [
    {
      "name": "StreakSlot1",
      "displayName": "Commit Streak 1",
      "description": "Streak kegiatan atau grup pilihanmu",
      "android": { "minWidth": 110, "minHeight": 60, "targetCellWidth": 2, "targetCellHeight": 1, "resizeMode": "none" }
    }
    // ...ulangi sampai StreakSlot8
  ]
}]
```

### 8.2 Model data baru (SQLite)

Tabel baru `widget_slots` (migrasi ditambahkan ke skema yang ada):

| Kolom | Keterangan |
|---|---|
| `slot_index` (PK) | 1..N |
| `target_type` | `activity` atau `group` |
| `target_id` | ID kegiatan atau grup |
| `created_at` | Waktu pemasangan (UTC ISO) |

Satu item hanya boleh menempati satu slot (unique pada `target_type + target_id`).

### 8.3 Kontrak data ke widget

Widget **tidak** membaca SQLite. App menghitung dan mengirim props:

```ts
type WidgetStreakProps = {
  slot: number;
  empty: boolean;
  kind: "activity" | "group";
  id: string;
  name: string;
  currentStreak: number;
  state: "done" | "pending" | "rest" | "broken";
  date: string; // tanggal lokal (YYYY-MM-DD) saat data dihitung
  members?: { name: string; done: boolean }[]; // hanya untuk grup
  progress?: { done: number; total: number };  // hanya untuk grup
};
```

### 8.4 Kapan widget diperbarui

Panggil fungsi `refreshWidgets()` (memanggil `updateSnapshot` untuk kedua jenis pada setiap slot) pada:
- Mencentang atau membatalkan centang kegiatan
- Rekonsiliasi pergantian hari saat app berjalan
- Perubahan jadwal, keanggotaan grup, arsip/pemulihan
- "Add to widget" atau "Remove from widget"
- App dibuka (foreground)

Letakkan pemanggilan ini di titik yang sama dengan `reconcileReminderSchedule()` dan **setelah** transaksi database selesai, bukan di dalam transaksi.

### 8.5 Batasan implementasi widget Android (`expo-widgets`)

- Kode widget berjalan di runtime terpisah: tanpa hook, tanpa akses state atau database app, tanpa kerja asinkron.
- Konstanta dan fungsi bantu harus dideklarasikan **di dalam** komponen widget (atau dikirim lewat props), bukan di level modul.
- Hanya sebagian komponen Jetpack Compose yang didukung: `Box`, `Column`, `Row`, `Text`, `Image`, `LazyColumn`, `Spacer`, dan beberapa lainnya. Modifier terbatas (`background`, `cornerRadius`, `padding`, `fillMax*`, `size`, `width`, `height`, dll.).
- Gambar harus ditulis ke `widgetsDirectory` dari app lalu dirujuk lewat path.
- `environment` di Android SDK 58 hanya menyediakan `colorScheme`, bukan ukuran widget. Layout 4x2 karena itu didaftarkan sebagai jenis widget `Wide` terpisah, dan varian dipilih saat pin (tidak bisa diubah setelah widget terpasang).
- Tidak ada timeline di Android, hanya `updateSnapshot` dan `reload`.

## 9. Risiko dan pertanyaan terbuka

| # | Risiko / pertanyaan | Rencana |
|---|---|---|
| R1 | Pilihan item **tidak bisa** dilakukan saat memasang widget di Android dengan `expo-widgets`; harus lewat "Add to widget" di app dan slot | Terima untuk MVP. Alternatif: `react-native-android-widget` (kemungkinan mendukung layar konfigurasi, perlu diverifikasi), dengan risiko tampilan dirender sebagai gambar |
| R2 | Tanpa timeline, widget bisa menampilkan data hari lalu setelah tengah malam jika app tidak dibuka | Sertakan `date` di data; tampilkan label tanggal bila basi; uji perilaku refresh di HP asli; pertimbangkan background task (perlu diuji, tidak dijamin) |
| R3 | Jumlah slot tetap (N=8) | Putuskan N. Terlalu banyak membuat daftar widget panjang; terlalu sedikit membatasi pengguna |
| R4 | Apakah app dapat meminta Android "pin widget" otomatis dari tombol "Add to widget" | Belum diketahui apakah `expo-widgets` mengeksposnya; jika tidak, gunakan petunjuk manual |
| R5 | Perilaku widget saat item diarsipkan | Putuskan satu perilaku (bagian 7) |
| R6 | Baterai, reboot, dan pembatasan background | Uji di perangkat asli (sesuai catatan pengujian di dokumen proyek) |
| R7 | Dukungan modifier dan gambar di Compose Android terbatas; ukuran widget tidak tersedia di environment SDK 58 | Jenis `Wide` terpisah dipakai untuk layout grup 4x2; verifikasi di perangkat |
| R8 | Android tidak menyediakan deep link tap widget melalui API `expo-widgets` yang digunakan | Tombol widget dapat membuka item saat proses app aktif; membuka app dari proses mati memerlukan intent native tambahan |

## 10. Kriteria penerimaan

1. Dari Activities dan Groups, "Add to widget" tersedia dan menetapkan item ke slot kosong.
2. Pengguna dapat memasang minimal 5 widget berbeda (3 individu + 2 grup) dan masing-masing menampilkan item yang benar.
3. Status `done`, `pending`, `rest`, `broken` tampil sesuai bagian 4 untuk kegiatan dan grup.
4. Mencentang atau membatalkan centang di app memperbarui widget tanpa perlu membuka ulang app.
5. Widget grup menyala hanya jika semua anggota selesai pada tanggal evaluasi grup.
6. Hari libur (tidak terjadwal) tidak menampilkan status putus.
7. Data yang bukan milik hari ini tidak ditampilkan sebagai "Selesai hari ini".
8. Mengarsipkan item atau melepasnya dari widget menghasilkan perilaku sesuai bagian 7.
9. Menekan widget membuka app ke item terkait atau ke Home.
10. Tidak ada logika streak terpisah: nilai widget sama dengan nilai di app.

## 11. Rencana pengerjaan

1. **Prototipe:** satu widget 2x2 dengan data tiruan, uji di development build.
2. **Data:** tabel `widget_slots`, fungsi pengumpul data, `refreshWidgets()`.
3. **UI app:** "Add to widget" dan "Remove from widget", daftar Widget di Settings.
4. **Semua slot dan status:** layout 2x2 dan 4x2, aset api.
5. **Pengujian perangkat asli:** pergantian hari, reboot, baterai, undo, arsip.
6. **Build:** karena perubahan bersifat native, kerjakan dalam **satu build** bersama perubahan native lain yang tertunda (hemat jatah build EAS).
