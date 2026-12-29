# ClaimQuest

Dashboard tuntutan perjalanan untuk seorang pengguna: isi borang, kira mileage, import tol dari PDF Touch 'n Go, imbas resit, lampirkan peta, kemudian simpan atau cetak semuanya sebagai satu PDF A4.

- **Laman** (repo ini): React, dihos di GitHub Pages. Tiada data atau kunci di dalamnya.
- **Backend** (`gas/Code.gs`): Google Apps Script dalam akaun Google anda. ID dan kata laluan disemak di sini. Data tuntutan dan bukti disimpan dalam folder Drive **ClaimQuest Data**.
- **AI**: DeepSeek, dipanggil dari backend sahaja. Tanpa API key, semua fungsi manual masih jalan.
- **Peta**: Google Maps melalui perkhidmatan `Maps` terbina dalam Apps Script. Tiada API key Maps diperlukan.

## 1. Pasang backend (sekali sahaja)

1. Buka [sheets.new](https://sheets.new) dan namakan Sheet itu, contohnya `ClaimQuest`.
2. **Extensions > Apps Script**. Padam kod sedia ada, tampal seluruh isi `gas/Code.gs`, simpan.
3. Pilih fungsi `pasang`, tekan **Run**, dan benarkan akses yang diminta. Google mungkin memaparkan amaran "app isn't verified" kerana skrip ini milik anda sendiri: **Advanced > Go to … > Allow**.
4. Refresh Sheet. Menu **ClaimQuest** akan muncul:
   - **1. Tetapkan ID dan kata laluan**: satu-satunya akaun. Guna kata laluan baharu, jangan sama dengan kata laluan PDF TNG.
   - **2. Tetapkan API key DeepSeek**: pilihan.
   - **Uji Google Maps**: pastikan jarak boleh dikira.
5. Kembali ke Apps Script: **Deploy > New deployment > Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**. Laman perlu boleh menghubungi backend; setiap permintaan data masih memerlukan log masuk.
6. Salin URL yang berakhir dengan `/exec`.

Kod dan langkah yang sama ada pada skrin log masuk laman: **Kali pertama? Belum ada ID?** > **Salin Code.gs**.

Bila `Code.gs` berubah: tampal kod baharu, simpan, kemudian **Deploy > Manage deployments > Edit > Version: New version > Deploy**. URL kekal sama.

## 2. Terbitkan laman

1. Dalam repo: **Settings > Pages > Source: GitHub Actions**. Pada pelan GitHub percuma, Pages memerlukan repo public.
2. Push ke `main`, atau jalankan workflow secara manual di tab **Actions**.
3. Buka laman, tampal URL `/exec` pada skrin log masuk (sekali bagi setiap peranti), dan log masuk.

Pilihan: simpan URL itu sebagai **Settings > Secrets and variables > Actions > Variables** bernama `VITE_API_URL` supaya medan URL tak muncul langsung. Nilai ini jadi awam di dalam kod laman. Jangan sesekali letak API key atau kata laluan dalam nilai `VITE_`.

## 3. Daftar profil (kali pertama)

Lepas log masuk pertama, app akan pandu lima langkah: diri, kenderaan (boleh lebih daripada satu), rumah, pejabat, dan tempat biasa. Setiap langkah disimpan. Semuanya boleh diubah kemudian dalam **Profil saya**. Sahkan kadar sekilometer dengan syarikat.

Tempat boleh dicari dengan alamat atau nama, ditetapkan dengan GPS semasa anda berada di situ, atau dengan **Tampal link Google Maps** (dalam Google Maps: Kongsi, Salin). Pin boleh dibetulkan atas peta. Borang mencetak nama pendek sahaja, contohnya Rumah atau HQ.

## Aliran kerja

1. **Tuntutan baru**, kemudian isi sendiri atau **Isi dengan AI**. Setiap cadangan AI diterima atau ditolak satu demi satu.
2. **Laluan**: ketik tempat berdaftar untuk Dari dan Ke, kemudian **Pilih laluan di peta**. Ketik garisan laluan yang diguna, atau ketik jalan yang dilalui supaya laluan dikira semula ikut situ. Km dan gambar peta diisi sendiri. Laluan yang kerap boleh disimpan sebagai **laluan biasa**. Atau tekan **Upload screenshot**: tempat dan km dibaca daripada screenshot Google Maps pada peranti, anda sahkan, dan gambar itu jadi bukti peta.
3. **Tol TNG**: pilih PDF, masukkan kata laluannya, tandakan transaksi untuk tuntutan.
4. **Resit**: imbas dengan kamera atau pilih gambar/PDF. Bucu resit dikesan dan dipotong sendiri pada peranti; tarik bucu untuk betulkan, dengan kanta pembesar. Semak jumlah yang dibaca; cetakan pudar boleh tersalah baca.
   Resit hotel (Agoda, Booking.com dan lain-lain): app isi nama hotel, daftar masuk, daftar keluar, bilik dan jumlah RM. Ia masuk ke bahagian ACCOMMODATION, yang dicetak hanya bila ada hotel.
5. **Eksport PDF**: betulkan apa yang belum lengkap, jana, kemudian **Simpan PDF** atau **Cetak**. Cetak pada A4, skala 100%.

PDF akhir juga disalin ke folder claim dalam Drive setiap kali dijana, dan menggantikan salinan lama.

**Selepas dibayar:** Semua tuntutan > **Dah dibayar**. Isi tarikh dan jumlah, upload resit bayaran daripada accountant (gambar atau PDF), dan claim dipindahkan ke arkib. Resit bayaran tak masuk ke PDF claim.

**Tandatangan:** lukis sekali semasa daftar atau dalam Profil saya. Ia disimpan dalam Apps Script anda dan masuk ke ruang Signature dalam PDF. Untuk satu claim, ia boleh dimatikan dalam Borang.

**E-invoice:** isi maklumat individu dan syarikat sekali dalam Profil saya. Pada resit, tekan **E-invoice**: app cari link borang daripada QR resit dan baca no. invois pada peranti. Anda salin maklumat satu ketik, atau guna penanda **ClaimQuest isi** untuk mengisi borang kedai. Anda sendiri yang semak dan hantar. E-invoice yang diterima boleh disimpan bersama resit, dan dimasukkan ke PDF claim jika mahu.

## Kongsi dengan kawan

Laman yang sama boleh diguna oleh sesiapa, tetapi setiap orang perlu backend sendiri: Google Sheet sendiri, `Code.gs` sendiri, ID, kata laluan dan API key DeepSeek sendiri (bahagian 1). Data setiap orang duduk dalam Drive masing-masing. Jangan kongsi Sheet, URL `/exec` atau log masuk anda. Ini hanya berfungsi selagi `VITE_API_URL` tak ditetapkan.

## Privasi

- Kata laluan log masuk disimpan sebagai hash bergaram. Lima cubaan salah mengunci log masuk 15 minit. Sesi tamat selepas 6 jam.
- PDF TNG dibuka pada peranti. Kata laluannya tak disimpan, tak dihantar ke backend, dan tak dihantar ke AI. Halaman penyata yang dipilih disimpan sebagai gambar di Drive anda.
- OCR berjalan pada peranti. Hanya teks yang anda lihat dan setujui dihantar ke DeepSeek; gambar tidak.
- PDF akhir tak berkunci. Wallet ID, baki dan transaksi lain boleh disembunyikan pada halaman eksport.
- Lupa kata laluan: tetapkan semula dari menu Sheet. Peranti hilang: **Log keluar semua peranti**.

## Pembangunan

```bash
npm ci
npm run dev      # http://localhost:5173
npm test         # unit dan Code.gs sebenar dengan perkhidmatan Google tiruan
npm run build    # semakan jenis dan binaan ke dist/
npm run aset     # lukis semula pixel art (Python + Pillow)
```

**Mod demo** pada skrin log masuk guna data rekaan dalam IndexedDB berasingan. AI ialah simulasi, Google Maps dimatikan, dan tiada permintaan rangkaian dibuat.

| Di mana | Nama | Kegunaan |
| --- | --- | --- |
| Script Properties | `PEMILIK` | ID dan hash kata laluan, ditulis oleh menu |
| Script Properties | `DEEPSEEK_API_KEY` | Ditulis oleh menu |
| Script Properties | `AI_MODEL` | Pilihan, ganti model DeepSeek lalai |
| Binaan laman | `VITE_API_URL` | Pilihan, URL `/exec` |
