# Commit — Update Flow Widget

**Versi:** 2.0 (menggantikan bagian alur pemasangan di `Commit_Widget_PRD.md`)
**Platform:** Android
**Expo SDK:** 58 (`expo-widgets` ~58.0.31)
**Status:** Siap dikoding, dengan satu gerbang pembuktian di awal (bagian 9)

> Dokumen ini hanya mengubah **alur pemasangan widget** dan hal-hal yang terdampak. Aturan status streak, desain widget (`widget-design-preview.png`), dan kontrak data tetap mengacu ke PRD pertama. Kalau ada yang bertentangan, dokumen ini yang berlaku.

---

## 1. Apa yang berubah

| | PRD pertama | Update flow ini |
|---|---|---|
| Cara memasang | Pengguna menetapkan item ke slot, lalu mencari "Commit Streak N" di daftar widget HP secara manual | Pengguna menekan **"Add to widget"** di daftar Activities/Groups, lalu **dialog sistem Android** langsung menawarkan pemasangan widget itu ke home screen |
| Peran slot | Terlihat oleh pengguna (harus dipilih manual) | **Detail internal**, tidak pernah dipilih pengguna |
| Prioritas pemasangan langsung | Fase 2 | **Fitur inti**, dibuktikan lebih dulu |
| Status pemasangan | Tidak dilacak | Dilacak: belum dipasang / menunggu / terpasang |

Alasan: mencari "Commit Streak 1…8" di daftar widget lambat, membingungkan, dan pengguna tidak tahu slot mana berisi apa.

## 2. Alur utama

1. Pengguna membuka menu sebuah kegiatan atau grup, lalu memilih **Add to widget**.
2. App memilih slot (bagian 4.2) dan menyimpan penetapannya.
3. App meminta Android memasang widget slot itu (`requestPinAppWidget`).
4. Android menampilkan dialog "Tambahkan ke layar utama?". Pengguna menekan **Tambah**.
5. Widget muncul di home screen dan langsung menampilkan item yang dipilih.
6. Saat app kembali ke foreground, app memeriksa slot mana yang benar-benar terpasang dan memperbarui statusnya di UI.

**Cadangan** (launcher tidak mendukung pin, atau permintaan gagal): tampilkan panduan singkat "Tekan lama home screen → Widgets → Commit → pilih widget yang berlabel *[nama item]*" bersama nama slot yang dipakai (mis. "Commit Streak 3").

## 3. Status item terhadap widget

| Status | Arti | Label di menu item |
|---|---|---|
| `none` | Belum ada di widget | "Add to widget" |
| `assigned` | Sudah ditetapkan ke slot, belum terdeteksi terpasang di home screen | "Menunggu dipasang · Coba lagi" |
| `placed` | Slot terdeteksi terpasang di home screen | "Remove from widget" |

**Batasan penting:** app **tidak bisa** menghapus widget dari home screen. "Remove from widget" hanya melepas penetapan item dari slot. Widget yang sudah terpasang menampilkan keadaan kosong ("Item dilepas. Hapus widget ini atau pilih item baru di Commit") sampai pengguna menghapusnya sendiri atau slot itu dipakai item lain.

## 4. Aturan slot

### 4.1 Jumlah
- 8 slot (`StreakSlot1` … `StreakSlot8`) sebagai nilai awal. Mengubah jumlah butuh build ulang.

### 4.2 Memilih slot saat "Add to widget"
Urutan prioritas:
1. Slot **tidak ditetapkan dan belum terpasang** (agar dialog pin muncul untuk widget baru).
2. Jika tidak ada, slot **tidak ditetapkan tapi sudah terpasang** (widget kosong di home screen). Slot ini langsung terisi tanpa dialog. Tampilkan toast: "Widget kosong di home screen diisi dengan [nama item]".
3. Jika semua slot terisi: tampilkan pesan "Slot widget penuh" dan tawarkan melepas item lain.

### 4.3 Aturan lain
- Satu item hanya boleh menempati satu slot.
- Penetapan tersimpan di database, bukan di memori.
- Mengarsipkan item tidak otomatis melepas slot. Widget menampilkan "Diarsipkan". Memulihkan item mengaktifkannya lagi. Menghapus permanen item melepas slot.

## 5. Modul native: `commit-widget-pin`

Modul lokal kecil (Expo Modules API, Android saja), diletakkan di `modules/commit-widget-pin/`. Modul lokal otomatis di-link oleh Expo, jadi tidak perlu mengubah manifest (kelas widget sudah dideklarasikan oleh plugin `expo-widgets`).

```ts
// API dari sisi JS
isPinSupported(): boolean
// true jika launcher saat ini mendukung pin widget (AppWidgetManager.isRequestPinAppWidgetSupported)

requestPin(slot: number): Promise<boolean>
// memanggil AppWidgetManager.requestPinAppWidget untuk kelas widget slot tersebut.
// true berarti permintaan diterima launcher, BUKAN berarti widget sudah terpasang.

getPlacedSlots(): number[]
// slot yang punya minimal satu instance di home screen
// (AppWidgetManager.getAppWidgetIds(ComponentName) tidak kosong)
```

Catatan implementasi:
- `ComponentName` memakai package app dan **nama kelas penyedia widget yang dihasilkan `expo-widgets`**. **Sudah terkonfirmasi dari hasil prebuild:** pola namanya `<package>.<name>Provider`, misalnya `<package>.StreakSlot1Provider` (manifest menulisnya `.StreakSlot1Provider`, relatif terhadap namespace app). Pastikan namespace di `android/app/build.gradle` sama dengan `android.package`; kalau berbeda, pakai namespace untuk awalan kelas.
- Jangan mengandalkan callback sukses dari Android untuk status. Gunakan `getPlacedSlots()` saat app foreground (lebih sederhana dan tahan pembatalan, reboot, atau pengguna menghapus widget).
- Nilai default aman: jika modul tidak ada (build lama), semua fungsi tidak melakukan apa-apa.

## 6. Struktur kode yang disarankan

```
modules/commit-widget-pin/            # modul native lokal (Kotlin)
widgets/streak-slots.ts               # createWidget('StreakSlot1'..'StreakSlot8', StreakWidget)
widgets/StreakWidget.tsx              # komponen widget (direktif 'widget')
features/widgets/widget-bridge.ts     # pembungkus aman (require dalam try/catch)
features/widgets/widget-slots-repository.ts   # tabel widget_slots
features/widgets/widget-data.ts       # hitung WidgetStreakProps dari service streak
features/widgets/widget-service.ts    # assign/release, requestPin, refreshWidgets, syncPlacedSlots
```

### 6.1 Pembungkus aman (wajib)
Semua pemakaian `expo-widgets` dan `commit-widget-pin` lewat `widget-bridge.ts`, dengan `require` di dalam `try/catch`. Tanpa ini, development build lama langsung error karena modul native belum ada.

### 6.2 Skeleton widget (acuan, bukan kode final)
Cek signature modifier di dokumentasi `@expo/ui/jetpack-compose` sebelum dipakai.

```tsx
// widgets/StreakWidget.tsx
import { Column, Row, Text, Spacer } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, paddingAll } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";

type Props = { /* WidgetStreakProps dari PRD pertama */ };

const StreakWidget = (props: Props) => {
  "widget";
  // SEMUA konstanta & helper harus dideklarasikan DI DALAM fungsi ini.
  const flame = props.state === "done" ? "🔥" : "⚫"; // ganti dengan Image setelah aset siap
  // ...render sesuai tabel status PRD pertama
  return (
    <Column modifiers={[fillMaxSize(), paddingAll(16) /* , background(...), cornerRadius(...) */]}>
      <Text>{props.name}</Text>
      <Row><Text>{flame}</Text><Text>{String(props.currentStreak)}</Text></Row>
      <Text>{/* teks status */}</Text>
    </Column>
  );
};
```

```ts
// widgets/streak-slots.ts  (dipakai sebagai initialLayout)
export const StreakSlots = Array.from({ length: 8 }, (_, i) =>
  createWidget(`StreakSlot${i + 1}`, StreakWidget, EMPTY_PROPS)
);
```

Kalau pola `Array.from` bermasalah dengan bundler widget, tulis delapan pemanggilan `createWidget` secara eksplisit.

### 6.3 `app.json`

```json
["expo-widgets", {
  "enableAndroid": true,
  "widgets": [
    {
      "name": "StreakSlot1",
      "displayName": "Commit Streak 1",
      "description": "Streak kegiatan atau grup dari Commit",
      "android": {
        "targetCellWidth": 2, "targetCellHeight": 2, "resizeMode": "both",
        "initialLayout": "./widgets/streak-slots.ts"
      }
    }
    // ...ulangi sampai StreakSlot8
  ]
}]
```

Pastikan `android.package` ada. Tidak ada `ios` karena MVP Android saja.

## 7. Kapan widget diperbarui

Panggil `refreshWidgets()` (memanggil `updateSnapshot` per slot terisi), **setelah** transaksi database selesai, pada:
- Centang atau batal centang
- Pergantian hari dan rekonsiliasi saat app berjalan
- Perubahan jadwal, keanggotaan grup, arsip/pemulihan
- Assign atau release slot
- App kembali ke foreground (sekaligus `syncPlacedSlots()`)

Tanpa timeline di Android, widget bisa menampilkan data hari lalu bila app tidak dibuka. Sertakan `date` di props dan tampilkan label tanggal bila bukan hari ini (sama seperti R2 di PRD pertama).

## 8. Data baru

Tabel `widget_slots` (migrasi baru):

| Kolom | Keterangan |
|---|---|
| `slot_index` (PK) | 1..8 |
| `target_type` | `activity` atau `group` |
| `target_id` | ID item |
| `assigned_at` | UTC ISO |

Status `placed` **tidak disimpan**. Ia dihitung saat foreground dari `getPlacedSlots()`, agar tidak basi bila pengguna menghapus widget dari home screen.

## 9. Gerbang pembuktian (kerjakan berurutan)

**Gerbang 0 — tanpa build (jatah build tidak terpakai)**
1. Tambah `expo-widgets` dan konfigurasi `app.json`, lalu jalankan `npx expo prebuild --platform android`.
2. Catat nama kelas penyedia widget dan `<receiver>` per slot di folder `android/`.
3. Verifikasi bahwa slot terdeteksi sebagai widget terpisah dengan `displayName` masing-masing.
4. Hapus folder `android/` lagi bila proyek ingin tetap tanpa folder native.

**Gerbang 1 — satu development build**
Gabungkan dalam **satu build**: `expo-widgets`, modul `commit-widget-pin`, ikon notifikasi, splash, dan ikon app yang masih tertunda. Tes di HP:
1. Tombol uji memanggil `requestPin(1)`. Dialog sistem muncul? Widget terpasang?
2. `getPlacedSlots()` mengembalikan `[1]` setelah terpasang, dan `[]` setelah widget dihapus manual?
3. `updateSnapshot` pada slot 1 mengubah isi widget?
4. Apakah dua widget (slot 1 dan 2) menampilkan data berbeda?
5. Apakah komponen widget berubah lewat hot reload atau perlu build ulang (menentukan cara mengerjakan desain)?

**Keputusan setelah Gerbang 1**
- Semua lolos → lanjut ke bagian 10.
- `requestPin` tidak jalan di launcher tertentu → pertahankan cadangan manual (bagian 2) dan lanjut.
- Pin tidak bisa sama sekali (kelas widget tidak ditemukan atau ditolak) → pakai alur manual penuh (PRD pertama) dan tinjau `react-native-android-widget` bila pilihan per-widget diperlukan.

## 10. Urutan pengerjaan setelah gerbang lolos

1. Tabel `widget_slots`, repository, dan migrasi.
2. `widget-data.ts`: hitung props dari service streak yang sudah ada (jangan membuat logika streak baru).
3. `widget-service.ts`: assign/release, `requestPin`, `syncPlacedSlots`, `refreshWidgets`.
4. UI: menu "Add to widget" / "Menunggu dipasang" / "Remove from widget" di Activities dan Groups, plus daftar Widget di Settings.
5. Komponen widget lengkap (empat status, 2x2, dan 4x2 untuk judul panjang/grup), aset api.
6. Panggilan `refreshWidgets()` di semua titik pada bagian 7.
7. Pengujian perangkat asli: pergantian hari, reboot, hapus widget manual, undo, arsip, launcher berbeda.

## 11. Kasus tepi

| Situasi | Perilaku |
|---|---|
| Pengguna menekan Batal di dialog | Status `assigned`, label "Menunggu dipasang · Coba lagi". Tidak otomatis melepas slot |
| Permintaan pin ditolak atau tidak didukung | Tampilkan panduan manual dengan nama slot |
| Pengguna menghapus widget dari home screen | `syncPlacedSlots()` mengubah status ke `assigned` |
| Pengguna memasang slot yang sama dua kali | Keduanya menampilkan isi yang sama, tidak dianggap error |
| Widget kosong terpasang, belum ada item | "Belum ada item. Buka Commit untuk memilih." |
| App di-uninstall dan dipasang ulang | Database kosong, widget lama (jika ada) kosong |
| Item diarsipkan | Widget menampilkan "Diarsipkan" |
| Semua slot penuh | Pesan penuh dan tawaran melepas item lain |
| Build tanpa modul native (build lama) | Fitur widget dilewati, app tetap berjalan |

## 12. Kriteria penerimaan

1. Dari daftar Activities dan Groups, "Add to widget" memunculkan dialog sistem tanpa pengguna membuka daftar widget HP.
2. Setelah pengguna menekan Tambah, widget di home screen menampilkan item yang dipilih.
3. Pengguna dengan 3 kegiatan dan 2 grup dapat memiliki 5 widget berbeda, masing-masing menampilkan item yang benar.
4. Status `none`, `assigned`, `placed` tampil benar dan diperbarui saat app kembali ke foreground.
5. Batal di dialog tidak merusak data dan bisa dicoba lagi.
6. Pada launcher yang tidak mendukung pin, panduan manual tampil dengan nama slot yang benar.
7. Menghapus widget dari home screen terdeteksi saat app dibuka.
8. Empat status widget (`done`, `pending`, `rest`, `broken`) sesuai PRD pertama.
9. Tidak ada crash pada build tanpa modul native.
10. Nilai di widget sama dengan nilai di app (tidak ada logika streak kedua).

## 13. Risiko dan pertanyaan terbuka

| # | Risiko / pertanyaan | Rencana |
|---|---|---|
| U1 | ~~Nama kelas penyedia widget dari `expo-widgets` belum diketahui~~ | **Selesai:** `.StreakSlotNProvider` terdaftar sebagai `<receiver>` di manifest hasil prebuild |
| U2 | `initialLayout` dengan satu file untuk banyak widget belum terverifikasi | Gerbang 0/1; cadangannya satu file per slot |
| U3 | Apakah widget bisa menerima ketukan untuk membuka app langsung ke item | Belum jelas dari dokumentasi; default membuka app. Uji di Gerbang 1 |
| U4 | Pratinjau di dialog pin bersifat umum, bukan isi item | Diterima. Isi muncul setelah terpasang |
| U5 | Perilaku `getAppWidgetIds` di berbagai launcher | Uji di minimal dua launcher/HP |
| U6 | Reset tengah malam tanpa timeline | Label tanggal; uji refresh di HP asli |
| U7 | Satu modul native tambahan menambah beban pemeliharaan | Modul dijaga sekecil mungkin (tiga fungsi) |

## 14. Rencana build

- Gerbang 0: nol build.
- Gerbang 1: **satu** development build (bersama semua perubahan native tertunda).
- Pengembangan lanjutan: pakai development build tersebut dengan `npx expo start --dev-client`. Build ulang hanya bila menambah modul native atau mengubah `app.json` widget.
- Build `preview`: sekali, setelah widget dan perubahan native lain stabil.
