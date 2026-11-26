# PWA Toko Preloved
Platform katalog barang preloved dengan storefront publik dan dashboard admin

| **INFORMASI DOKUMEN** | **DETAIL**                                                        |
|-----------------------|-------------------------------------------------------------------|
| Nama produk           | PWA Toko Preloved (nama produk/brand final belum ditentukan)      |
| Jenis dokumen         | Product Requirements Document (PRD)                               |
| Versi dokumen         | 1.0 – baseline kebutuhan MVP                                      |
| Tanggal               | 25 November 2026                                                  |
| Platform              | Progressive Web App (PWA), responsif untuk mobile dan desktop     |
| Tech stack utama      | React + Vite + TypeScript + Tailwind CSS + Supabase               |
| Model bisnis          | Single-vendor / toko pribadi; transaksi awal melalui WhatsApp     |
| Status                | Draft lengkap untuk validasi dan persetujuan sebelum implementasi |

Dokumen ini mendefinisikan kebutuhan produk, perilaku sistem, batasan MVP, rancangan data, keamanan, dan kriteria penerimaan. Detail yang belum diputuskan ditandai sebagai asumsi atau keputusan terbuka agar tidak dianggap sebagai keputusan final.

# Kontrol Dokumen

| **Versi** | **Tanggal**      | **Penyusun**                   | **Perubahan**                                        |
|-----------|------------------|--------------------------------|------------------------------------------------------|
| 1.0       | 25 November 2026 | Product Owner / Tim Pengembang | Penyusunan baseline PRD untuk MVP PWA toko preloved. |

## Status Persetujuan

| **Peran**                    | **Nama**         | **Status**             | **Tanggal** |
|------------------------------|------------------|------------------------|-------------|
| Product Owner / Pemilik Toko | Belum ditentukan | Menunggu persetujuan   | \-          |
| Developer                    | Belum ditentukan | Menunggu review teknis | \-          |
| Reviewer / QA                | Belum ditentukan | Menunggu review        | \-          |

## Cara Membaca Dokumen

PRD ini menjadi acuan bersama untuk desain UI/UX, implementasi frontend, konfigurasi Supabase, pengujian, dan rilis. Persyaratan ber-ID (misalnya FR-PUB-01) dapat digunakan sebagai referensi pada issue tracker dan test case. Prioritas MUST menunjukkan fitur wajib agar MVP dapat dirilis; SHOULD adalah fitur penting tetapi masih dapat ditunda; COULD adalah peningkatan opsional.

# Daftar Isi

- 1. Ringkasan Eksekutif

- 2. Latar Belakang dan Permasalahan

- 3. Visi, Prinsip, Tujuan, dan Metrik

- 4. Pengguna, Stakeholder, dan Persona

- 5. Asumsi, Batasan, dan Keputusan Produk

- 6. Ruang Lingkup dan Prioritas

- 7. Alur Pengguna dan User Journey

- 8. Arsitektur Informasi dan Struktur Halaman

- 9. Spesifikasi Fungsional

- 10. Aturan Bisnis

- 11. Kebutuhan Konten dan Pengelolaan Produk

- 12. UX, UI, dan Design System

- 13. Arsitektur Teknis

- 14. Rancangan Database Supabase

- 15. Keamanan, Privasi, dan Hak Akses

- 16. Persyaratan PWA dan Offline

- 17. Persyaratan Nonfungsional

- 18. Kondisi UI, Validasi, dan Penanganan Error

- 19. Analitik dan Indikator Keberhasilan

- 20. Strategi Pengujian dan Kriteria Penerimaan

- 21. Deployment, Operasional, dan Pemeliharaan

- 22. Tahapan Implementasi dan Rilis

- 23. Risiko dan Mitigasi

- 24. Keputusan Terbuka

- 25. Glosarium dan Referensi

# 1. Ringkasan Eksekutif

PWA Toko Preloved adalah aplikasi web progresif yang digunakan pemilik toko untuk memajang, memperbarui, dan mengelola barang preloved secara mandiri. Pengunjung dapat menjelajahi katalog, mencari produk, melihat foto dan informasi kondisi barang, memeriksa ketersediaan, lalu menghubungi penjual melalui WhatsApp untuk menanyakan atau melanjutkan pembelian.

Produk dibangun dengan React, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, dan Supabase. Supabase menjadi backend terkelola untuk autentikasi admin, PostgreSQL, penyimpanan gambar, dan kebijakan Row Level Security (RLS). Vercel digunakan untuk meng-host frontend. Express.js, custom JWT, bcryptjs, dan Axios tidak termasuk stack MVP karena kebutuhan awal dapat dipenuhi langsung melalui Supabase JS SDK dan RLS.

> **Keputusan arsitektur inti**
>
> MVP menggunakan frontend React + Vite yang terhubung langsung ke Supabase melalui @supabase/supabase-js. Tidak ada server Express terpisah. Logika istimewa yang memerlukan secret atau validasi server-side di masa mendatang harus dipindahkan ke Supabase Edge Functions atau layanan server tepercaya, bukan diletakkan di browser.

## Ringkasan Produk

| **Aspek**          | **Definisi**                                                                                                             |
|--------------------|--------------------------------------------------------------------------------------------------------------------------|
| Model layanan      | Single-vendor storefront: satu pemilik toko atau sejumlah kecil admin tepercaya mengelola satu katalog.                  |
| Target kanal       | Link dari Instagram, TikTok, WhatsApp, komunitas, dan pencarian web; diakses melalui browser atau dipasang sebagai PWA.  |
| Cara transaksi MVP | Click-to-WhatsApp. Aplikasi menyiapkan pesan produk; kesepakatan, pembayaran, dan pengiriman dilakukan di luar aplikasi. |
| Aktor utama        | Pengunjung/pembeli dan admin/pemilik toko.                                                                               |
| Sumber data utama  | Supabase PostgreSQL dan Supabase Storage.                                                                                |
| Keamanan data      | RLS pada tabel, kebijakan Storage, admin yang diprovisi secara manual, dan secret key hanya di lingkungan tepercaya.     |
| Target perangkat   | Mobile-first; mendukung smartphone, tablet, dan desktop modern.                                                          |

# 2. Latar Belakang dan Permasalahan

## 2.1 Latar Belakang

Penjualan barang preloved sering dimulai melalui unggahan media sosial dan percakapan personal. Cara tersebut mudah dimulai, tetapi katalog dapat tercecer di antara banyak unggahan, informasi ukuran/kondisi tidak konsisten, dan status ketersediaan sulit dipantau ketika jumlah barang bertambah. Pemilik toko juga harus berulang kali menjawab pertanyaan dasar mengenai harga, kondisi, ukuran, foto tambahan, dan cara pembelian.

## 2.2 Permasalahan yang Ingin Diselesaikan

- Informasi produk tersebar di berbagai unggahan atau percakapan sehingga calon pembeli kesulitan menemukan barang tertentu.

- Calon pembeli tidak selalu memperoleh informasi yang konsisten mengenai kondisi, ukuran, harga, dan ketersediaan barang.

- Pemilik toko membutuhkan cara sederhana untuk menambah, mengubah, mengarsipkan, dan menandai barang sebagai reserved atau sold.

- Katalog media sosial tidak selalu menyediakan pengalaman pencarian, filter, dan detail produk yang terstruktur.

- Pengalaman membuka katalog di perangkat mobile perlu cepat, mudah dibaca, dan dapat dipasang seperti aplikasi.

## 2.3 Pernyataan Masalah

> **Problem statement**
>
> Pemilik toko preloved membutuhkan satu katalog digital yang terstruktur dan mudah diperbarui, sedangkan calon pembeli membutuhkan informasi barang yang jelas dan cara menghubungi penjual tanpa proses checkout yang rumit.

## 2.4 Peluang Produk

Aplikasi dapat menjadi pusat katalog yang dibagikan melalui kanal sosial. Pengalaman visual yang rapi, foto yang memadai, informasi kondisi yang transparan, dan tombol WhatsApp yang kontekstual diharapkan mengurangi hambatan sebelum pembelian.

# 3. Visi, Prinsip, Tujuan, dan Metrik

## 3.1 Visi Produk

Menyediakan pengalaman belanja preloved yang bersih, transparan, dan praktis melalui katalog digital yang mudah diakses serta mudah dikelola pemilik toko.

## 3.2 Prinsip Produk

- Clarity first: informasi harga, kondisi, ukuran, dan status barang harus mudah ditemukan.

- Visual-led catalog: foto menjadi elemen utama, tetapi tidak boleh mengorbankan keterbacaan dan performa.

- Mobile-first: tampilan dan interaksi dirancang terlebih dahulu untuk layar smartphone.

- Low-friction purchase: pembeli dapat menghubungi penjual dari halaman produk tanpa membuat akun.

- Owner-operated: pengelolaan katalog harus dapat dilakukan tanpa pengetahuan teknis.

- Secure by default: setiap akses tulis divalidasi melalui autentikasi dan RLS, bukan hanya proteksi UI.

## 3.3 Tujuan Bisnis

- Memusatkan semua barang preloved aktif dalam satu katalog yang dapat dibagikan.

- Meningkatkan jumlah pertanyaan pembelian yang relevan melalui tombol WhatsApp di setiap produk.

- Mengurangi waktu pemilik toko untuk memperbarui informasi dan status barang.

- Menghindari pertanyaan berulang dengan menyediakan detail produk yang lengkap.

- Membangun fondasi yang dapat dikembangkan menjadi pengelolaan pesanan apabila dibutuhkan.

## 3.4 Tujuan Pengguna

- Pembeli dapat menemukan produk melalui kategori, pencarian, dan filter.

- Pembeli dapat memahami kondisi dan ketersediaan sebelum menghubungi penjual.

- Admin dapat menambah atau memperbarui produk dari dashboard responsif.

- Admin dapat memperbarui status produk secara cepat setelah ada kesepakatan transaksi.

## 3.5 Metrik Keberhasilan

| **Metrik**                     | **Definisi / Cara Hitung**                                                                | **Target Awal (indikatif)**                                    |
|--------------------------------|-------------------------------------------------------------------------------------------|----------------------------------------------------------------|
| Kelengkapan katalog            | Persentase produk aktif yang memiliki foto cover, harga, deskripsi, kondisi, dan status.  | ≥ 95%                                                          |
| Keberhasilan tindakan WhatsApp | Jumlah klik CTA WhatsApp dibanding kunjungan halaman detail produk.                       | Baseline diukur pada 30 hari pertama                           |
| Waktu publikasi produk         | Waktu dari mulai membuat produk sampai produk berhasil dipublikasikan.                    | Median ≤ 3 menit setelah konten siap                           |
| Kegagalan operasi admin        | Persentase operasi tambah/edit/hapus/upload yang gagal.                                   | \< 2% pada pemantauan awal                                     |
| Performa halaman katalog       | LCP, INP, CLS pada perangkat dan jaringan yang representatif.                             | Target Core Web Vitals: LCP ≤ 2,5 dtk; INP ≤ 200 ms; CLS ≤ 0,1 |
| Error akses langsung rute      | Rute produk/kategori yang dibuka langsung atau di-refresh tidak menghasilkan 404 hosting. | 0 error konfigurasi                                            |

Angka target di atas merupakan sasaran awal produk, bukan klaim performa yang sudah dicapai. Target perlu dikaji ulang setelah tersedia data trafik, perangkat, dan perilaku pembeli.

# 4. Pengguna, Stakeholder, dan Persona

## 4.1 Stakeholder

| **Stakeholder**              | **Kepentingan**                                                       | **Tanggung Jawab**                                               |
|------------------------------|-----------------------------------------------------------------------|------------------------------------------------------------------|
| Pemilik toko / Product Owner | Penjualan, identitas brand, kebijakan produk, dan pengalaman pembeli. | Menentukan katalog, harga, kontak, konten, dan prioritas fitur.  |
| Admin toko                   | Pengelolaan produk harian.                                            | Login, memperbarui katalog, foto, kategori, serta status produk. |
| Pembeli / Pengunjung         | Menemukan barang dan menghubungi penjual.                             | Menelusuri katalog, membaca detail, dan mengirim pertanyaan.     |
| Developer                    | Kualitas teknis dan implementasi.                                     | Membangun UI, integrasi Supabase, keamanan, deployment.          |
| QA / Tester                  | Kesesuaian implementasi terhadap kebutuhan.                           | Menguji alur, RLS, PWA, responsivitas, dan regresi.              |

## 4.2 Persona Primer: Pembeli

| **Atribut**     | **Deskripsi**                                                                             |
|-----------------|-------------------------------------------------------------------------------------------|
| Nama persona    | Nadia – pembeli preloved melalui media sosial (persona ilustratif).                       |
| Tujuan          | Menemukan pakaian/barang yang sesuai ukuran, kondisi, gaya, dan anggaran.                 |
| Perilaku        | Sering membuka tautan dari Instagram atau WhatsApp melalui smartphone.                    |
| Kebutuhan       | Foto yang jelas, kondisi sebenarnya, harga, ukuran, status tersedia, dan respons penjual. |
| Frustrasi       | Foto kurang jelas, deskripsi tidak lengkap, barang sudah terjual tetapi belum diperbarui. |
| Kriteria sukses | Dapat memutuskan apakah produk layak ditanyakan dalam beberapa menit.                     |

## 4.3 Persona Sekunder: Admin / Pemilik Toko

| **Atribut**     | **Deskripsi**                                                                                           |
|-----------------|---------------------------------------------------------------------------------------------------------|
| Nama persona    | Pemilik toko (persona ilustratif).                                                                      |
| Tujuan          | Mempublikasikan barang dengan cepat dan menjaga status katalog tetap akurat.                            |
| Perilaku        | Mengelola toko sendiri dari smartphone atau laptop; tidak selalu berada di depan komputer.              |
| Kebutuhan       | Form produk sederhana, upload banyak foto, edit harga/deskripsi, dan perubahan status cepat.            |
| Frustrasi       | Proses administrasi rumit, foto gagal diunggah, atau harus menghubungi developer untuk perubahan kecil. |
| Kriteria sukses | Dapat mengelola produk tanpa bantuan teknis dan tanpa risiko data publik berubah oleh pengguna lain.    |

## 4.4 Level Akses

| **Aktor**                    | **Akses**                                                                                                                          |
|------------------------------|------------------------------------------------------------------------------------------------------------------------------------|
| Pengunjung anonim            | Melihat produk yang published, kategori aktif, informasi toko, dan membuka tautan WhatsApp.                                        |
| Admin terautentikasi         | Melihat seluruh produk termasuk draft/archived, mengelola produk, gambar, kategori, dan pengaturan toko.                           |
| Service / migration operator | Melakukan provisioning admin, migrasi database, dan operasi pemeliharaan melalui kredensial tepercaya; bukan akun pengguna publik. |

# 5. Asumsi, Batasan, dan Keputusan Produk

## 5.1 Asumsi Baseline

- Aplikasi digunakan oleh satu toko milik satu penjual; tidak ada registrasi penjual atau katalog multi-vendor.

- Pembeli tidak diwajibkan membuat akun.

- Hanya admin yang dapat membuat dan memperbarui konten katalog.

- Pembelian MVP dilakukan melalui percakapan WhatsApp. Aplikasi tidak memproses pembayaran.

- Barang preloved umumnya unik; stok default adalah satu unit. Jika kelak ada barang dengan kuantitas lebih dari satu, model stok dapat ditambahkan.

- Nomor WhatsApp, nama toko, tautan media sosial, dan kebijakan toko disediakan oleh pemilik.

- Pemilik memiliki akun Supabase dan proyek Vercel yang dikelola dengan akses yang sesuai.

## 5.2 Batasan MVP

- Tidak ada checkout/cart dan pembayaran online.

- Tidak ada sinkronisasi stok otomatis dari marketplace lain.

- Tidak ada ongkos kirim atau integrasi kurir.

- Tidak ada akun pembeli, review, rating, komentar, atau chat internal.

- Tidak ada aplikasi native iOS/Android; distribusi melalui browser dan instalasi PWA.

- Tidak ada dashboard analitik penjualan yang kompleks.

## 5.3 Keputusan Produk yang Direkomendasikan

| **Topik**        | **Keputusan Baseline**                                                                                     | **Alasan**                                                   |
|------------------|------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------|
| Autentikasi      | Supabase Auth; akun admin diprovisi manual; pendaftaran publik dimatikan.                                  | Toko tunggal tidak membutuhkan registrasi mandiri.           |
| Pembelian        | CTA WhatsApp dengan pesan otomatis berisi nama produk, harga, dan URL detail.                              | Meminimalkan kompleksitas transaksi.                         |
| Stok barang unik | Status available / reserved / sold; admin memperbarui secara manual.                                       | Sesuai model barang preloved satuan.                         |
| Foto             | Supabase Storage bucket untuk foto produk; format WebP/JPEG/PNG.                                           | Foto merupakan konten utama katalog.                         |
| Realtime         | Tidak wajib pada MVP; gunakan refresh/invalidation setelah perubahan admin.                                | Mengurangi subscription yang tidak dibutuhkan.               |
| Offline          | App shell dan halaman yang pernah diakses dapat memiliki fallback; operasi tulis admin memerlukan koneksi. | Menghindari perubahan data yang tertunda dan konflik status. |

> **Catatan asumsi**
>
> Jika toko membutuhkan pembayaran langsung di aplikasi, pencatatan pesanan, banyak admin dengan permission berbeda, atau stok multi-unit, PRD perlu direvisi sebelum fitur tersebut dibangun.

# 6. Ruang Lingkup dan Prioritas

## 6.1 MVP – Wajib (MUST)

| **Kode** | **Kapabilitas**    | **Cakupan**                                                                                                |
|----------|--------------------|------------------------------------------------------------------------------------------------------------|
| MVP-01   | Storefront publik  | Beranda, katalog, kategori, pencarian, filter dasar, halaman detail produk.                                |
| MVP-02   | Detail produk      | Galeri foto, harga, kondisi, ukuran/atribut relevan, deskripsi, status, tombol WhatsApp.                   |
| MVP-03   | Manajemen produk   | Admin login, daftar produk, tambah, edit, draft/publish/archive, perubahan status available/reserved/sold. |
| MVP-04   | Manajemen gambar   | Upload beberapa foto, pilih cover, atur urutan, hapus foto.                                                |
| MVP-05   | Manajemen kategori | Tambah, edit, aktif/nonaktif kategori, urutan kategori.                                                    |
| MVP-06   | Pengaturan toko    | Nama toko, nomor WhatsApp, deskripsi singkat, tautan sosial, lokasi umum bila disetujui.                   |
| MVP-07   | Keamanan           | Supabase Auth, RLS database, policy Storage, pemisahan kredensial publik dan rahasia.                      |
| MVP-08   | PWA dasar          | Web manifest, icon, installability, service worker, caching app shell, fallback offline.                   |
| MVP-09   | Deployment         | Vercel production dan preview, konfigurasi environment, rewrite SPA.                                       |
| MVP-10   | Kualitas           | Validasi form, loading/error/empty states, responsive UI, pengujian inti.                                  |

## 6.2 Fitur SHOULD / Setelah MVP Stabil

- Wishlist lokal di perangkat pengguna.

- Filter lebih lanjut berdasarkan merek, ukuran, warna, rentang harga, dan kondisi jika data produk konsisten.

- Produk unggulan, produk terbaru, dan label promo.

- Analitik sederhana: page view produk dan klik WhatsApp, dengan kebijakan privasi yang jelas.

- Halaman tentang toko, panduan pembelian, FAQ, kebijakan retur, dan kebijakan privasi.

- Notifikasi update katalog (mis. browser push) hanya jika ada kebutuhan nyata dan izin pengguna.

## 6.3 Fitur COULD / Pengembangan Lanjutan

- Pencatatan order di dashboard admin.

- Payment gateway dan webhook pembayaran.

- Perhitungan ongkir atau integrasi kurir.

- Multi-admin dengan role terpisah (owner/editor).

- SEO tingkat lanjut melalui prerender/SSR atau migrasi ke framework yang mendukung SSR.

- Import/export katalog CSV, audit log, dan bulk edit.

## 6.4 Out of Scope

- Marketplace multi-penjual, komisi, dan payout.

- Rekomendasi berbasis AI atau personalisasi kompleks.

- Chat internal dan sistem negosiasi.

- Verifikasi autentisitas barang atau penilaian kondisi otomatis.

- Sistem logistik, retur, refund, dan dispute resolution.

# 7. Alur Pengguna dan User Journey

## 7.1 Journey Pembeli: Menemukan dan Menanyakan Produk

1.  Pembeli membuka tautan toko dari media sosial atau mengetik URL.

2.  Sistem menampilkan halaman beranda dan katalog produk yang sudah dipublikasikan.

3.  Pembeli menelusuri produk melalui kategori, pencarian, filter, atau urutan terbaru/harga.

4.  Pembeli membuka detail produk dan memeriksa foto, harga, ukuran, kondisi, deskripsi, serta status.

5.  Jika barang tersedia atau masih dapat ditanyakan, pembeli menekan tombol WhatsApp.

6.  Aplikasi membuka WhatsApp dengan pesan terisi otomatis: nama produk, harga, dan tautan produk.

7.  Pembeli mengirim pesan dan melanjutkan kesepakatan langsung dengan penjual.

8.  Admin memperbarui status barang menjadi reserved atau sold setelah transaksi dikonfirmasi.

## 7.2 Journey Admin: Menambahkan Produk

9.  Admin membuka /admin/login dan memasukkan email serta password.

10. Sistem memvalidasi sesi melalui Supabase Auth dan memastikan akun memiliki hak admin.

11. Admin membuka menu Produk lalu memilih Tambah Produk.

12. Admin mengisi nama, harga, kategori, kondisi, deskripsi, atribut, dan status publikasi.

13. Admin mengunggah foto, memilih foto cover, serta mengurutkan foto.

14. Admin menyimpan sebagai draft atau memublikasikan produk.

15. Sistem memvalidasi input, menyimpan data dan metadata foto, lalu memperbarui cache katalog.

16. Produk yang published muncul di storefront sesuai aturan visibilitas.

## 7.3 Journey Admin: Memperbarui Status Barang

17. Admin mencari produk melalui daftar atau pencarian dashboard.

18. Admin membuka aksi cepat/perubahan status pada produk.

19. Admin memilih reserved atau sold dan mengonfirmasi perubahan.

20. Sistem menyimpan perubahan pada database dan menampilkan status terbaru di storefront setelah cache diperbarui.

## 7.4 Journey Admin: Sesi dan Keluar

Admin dapat memuat ulang halaman tanpa kehilangan sesi selama sesi Supabase masih valid. Ketika logout, sistem mengakhiri sesi melalui Supabase Auth, membersihkan state sensitif di aplikasi, dan mengarahkan admin kembali ke halaman login. Rute admin harus memvalidasi status autentikasi saat aplikasi dibuka langsung, bukan hanya mengandalkan navigasi internal.

# 8. Arsitektur Informasi dan Struktur Halaman

## 8.1 Sitemap Publik

| **Rute**          | **Halaman**                 | **Tujuan**                                                                           |
|-------------------|-----------------------------|--------------------------------------------------------------------------------------|
| /                 | Beranda                     | Memperkenalkan toko, menampilkan produk unggulan/terbaru, kategori, dan CTA katalog. |
| /products         | Semua Produk                | Daftar produk, pencarian, filter, pengurutan, pagination/infinite loading.           |
| /products/:slug   | Detail Produk               | Informasi lengkap satu produk, galeri, status, CTA WhatsApp.                         |
| /categories/:slug | Kategori                    | Daftar produk dari kategori terpilih.                                                |
| /about            | Tentang Toko (opsional MVP) | Cerita singkat, nilai, dan informasi toko.                                           |
| /contact          | Kontak                      | WhatsApp dan kanal sosial resmi.                                                     |
| /privacy          | Kebijakan Privasi           | Informasi pemrosesan data dan cookie/storage yang digunakan.                         |
| /offline          | Offline Fallback            | Menjelaskan koneksi tidak tersedia dan tindakan yang dapat dilakukan.                |
| \*                | Not Found                   | Halaman 404 dengan navigasi kembali ke katalog.                                      |

## 8.2 Sitemap Admin

| **Rute**                 | **Halaman**     | **Komponen/Kegunaan**                                                    |
|--------------------------|-----------------|--------------------------------------------------------------------------|
| /admin/login             | Login Admin     | Form email/password, validasi, loading, error.                           |
| /admin                   | Dashboard       | Ringkasan jumlah produk published, draft, reserved, sold; shortcut aksi. |
| /admin/products          | Daftar Produk   | Tabel/kartu produk, search, filter status, sort, pagination.             |
| /admin/products/new      | Tambah Produk   | Form data produk dan upload foto.                                        |
| /admin/products/:id/edit | Edit Produk     | Form terisi data saat ini, pengelolaan foto dan status.                  |
| /admin/categories        | Kategori        | Daftar, tambah, edit, ubah status aktif, atur urutan.                    |
| /admin/settings          | Pengaturan Toko | Nama toko, WhatsApp, sosial media, deskripsi dan preferensi tampilan.    |

## 8.3 Navigasi dan Layout

- Storefront: header minimal berisi logo/nama toko, navigasi katalog, kategori, dan ikon/menu mobile.

- Footer: tautan kontak, sosial media, kebijakan privasi, dan copyright.

- Admin: sidebar pada desktop dan drawer/bottom navigation yang sesuai pada mobile; konten utama tidak tertutup navigasi perangkat.

- Breadcrumb digunakan pada detail produk dan kategori bila membantu orientasi.

- CTA WhatsApp harus terlihat jelas pada detail produk; pada mobile dapat menggunakan sticky action bar selama tidak menutupi konten atau kontrol sistem.

# 9. Spesifikasi Fungsional

Setiap kebutuhan menggunakan ID unik. Acceptance criteria menjelaskan kondisi minimal agar sebuah fitur dapat dinyatakan selesai. Prioritas: MUST = wajib MVP; SHOULD = penting tetapi dapat dijadwalkan setelah rilis awal; COULD = opsional.

## 9.1 Storefront Publik

| **ID**    | **Prioritas** | **Kebutuhan**                        | **Kriteria Penerimaan**                                                                                                                                      |
|-----------|---------------|--------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------|
| FR-PUB-01 | MUST          | Menampilkan beranda toko.            | Halaman memuat identitas toko, CTA katalog, kategori, serta produk unggulan/terbaru jika datanya tersedia; tanpa data tetap memiliki empty state yang rapi.  |
| FR-PUB-02 | MUST          | Menampilkan daftar produk published. | Hanya produk dengan publication_status=published ditampilkan kepada publik; draft dan archived tidak bocor melalui query atau URL.                           |
| FR-PUB-03 | MUST          | Menampilkan kartu produk.            | Kartu menampilkan foto cover, nama, harga IDR, label kondisi, dan indikator ketersediaan yang relevan.                                                       |
| FR-PUB-04 | MUST          | Menampilkan halaman detail produk.   | Detail menampilkan seluruh data publik, galeri foto, kategori, status, dan CTA sesuai status produk.                                                         |
| FR-PUB-05 | MUST          | Pencarian produk.                    | Pencarian berdasarkan nama produk (dan brand bila digunakan); pencarian kosong menampilkan empty state, input dapat dihapus.                                 |
| FR-PUB-06 | MUST          | Filter kategori dan status.          | Pengunjung dapat memfilter berdasarkan kategori dan ketersediaan; kombinasi filter menghasilkan hasil yang konsisten.                                        |
| FR-PUB-07 | SHOULD        | Pengurutan katalog.                  | Mendukung terbaru, harga terendah, dan harga tertinggi; urutan ditampilkan konsisten.                                                                        |
| FR-PUB-08 | MUST          | CTA WhatsApp per produk.             | Membuka wa.me dengan nomor dari pengaturan toko dan pesan terisi otomatis berisi nama produk serta URL detail; tidak mengirim pesan tanpa tindakan pengguna. |
| FR-PUB-09 | MUST          | Menampilkan status barang.           | Available, Reserved, dan Sold ditampilkan dengan label teks yang jelas, tidak hanya warna.                                                                   |
| FR-PUB-10 | SHOULD        | Berbagi tautan produk.               | Pengguna dapat menyalin atau membagikan URL produk jika Web Share API tersedia; fallback copy link disediakan.                                               |
| FR-PUB-11 | MUST          | Responsif.                           | Konten dapat digunakan pada lebar layar 360 px ke atas dan desktop tanpa horizontal overflow yang tidak disengaja.                                           |
| FR-PUB-12 | MUST          | Rute langsung.                       | URL detail dan kategori yang dibuka langsung atau di-refresh tetap memuat halaman React melalui konfigurasi hosting yang benar.                              |

## 9.2 Autentikasi dan Akses Admin

| **ID**     | **Prioritas** | **Kebutuhan**                | **Kriteria Penerimaan**                                                                                                           |
|------------|---------------|------------------------------|-----------------------------------------------------------------------------------------------------------------------------------|
| FR-AUTH-01 | MUST          | Login admin email/password.  | Admin dapat login dengan kredensial Supabase Auth yang valid; input tidak menampilkan password dalam bentuk teks.                 |
| FR-AUTH-02 | MUST          | Proteksi rute admin.         | Pengunjung tanpa sesi diarahkan ke login; pengguna login yang bukan admin ditolak dan tidak memperoleh akses data admin.          |
| FR-AUTH-03 | MUST          | Pemulihan sesi.              | Sesi yang masih valid dipulihkan saat reload; status loading auth ditampilkan agar halaman admin tidak berkedip ke konten publik. |
| FR-AUTH-04 | MUST          | Logout.                      | Logout memanggil Supabase Auth, membersihkan state query sensitif, dan mengarahkan ke login.                                      |
| FR-AUTH-05 | MUST          | Tidak ada registrasi publik. | Tidak ada halaman sign-up admin yang dapat diakses umum; admin ditambahkan melalui proses provisioning tepercaya.                 |
| FR-AUTH-06 | SHOULD        | Reset password.              | Admin dapat memulai reset password melalui email sesuai konfigurasi Supabase Auth dan domain redirect yang diizinkan.             |

## 9.3 Dashboard dan Manajemen Produk

| **ID**    | **Prioritas** | **Kebutuhan**        | **Kriteria Penerimaan**                                                                                                         |
|-----------|---------------|----------------------|---------------------------------------------------------------------------------------------------------------------------------|
| FR-ADM-01 | MUST          | Ringkasan dashboard. | Menampilkan jumlah produk published, draft, reserved, sold; angka berasal dari query database dan memiliki loading/error state. |
| FR-ADM-02 | MUST          | Daftar produk admin. | Admin dapat melihat produk termasuk draft dan archived; daftar menyediakan pencarian, filter, sort, dan pagination.             |
| FR-ADM-03 | MUST          | Tambah produk.       | Form memvalidasi field wajib; produk dapat disimpan sebagai draft atau published.                                               |
| FR-ADM-04 | MUST          | Edit produk.         | Admin dapat mengubah data produk; nilai lama dimuat sebelum form dapat disimpan.                                                |
| FR-ADM-05 | MUST          | Arsipkan produk.     | Produk dapat diubah menjadi archived; produk tidak tampil pada katalog publik tetapi tetap tersedia untuk admin.                |
| FR-ADM-06 | MUST          | Ubah ketersediaan.   | Admin dapat mengubah available/reserved/sold; perubahan dikonfirmasi dan tercermin pada detail publik setelah cache diperbarui. |
| FR-ADM-07 | MUST          | Validasi slug unik.  | Slug produk harus unik; sistem memberi pesan yang dapat dipahami jika slug sudah digunakan.                                     |
| FR-ADM-08 | SHOULD        | Produk unggulan.     | Admin dapat memilih produk unggulan dan storefront menampilkannya pada area yang ditentukan.                                    |
| FR-ADM-09 | SHOULD        | Aksi cepat.          | Status produk dapat diubah dari daftar tanpa harus masuk ke halaman edit, dengan konfirmasi untuk perubahan penting.            |

## 9.4 Foto Produk

| **ID**    | **Prioritas** | **Kebutuhan**   | **Kriteria Penerimaan**                                                                                                           |
|-----------|---------------|-----------------|-----------------------------------------------------------------------------------------------------------------------------------|
| FR-IMG-01 | MUST          | Upload foto.    | Admin dapat mengunggah beberapa gambar dengan format yang diizinkan dan ukuran file dibatasi.                                     |
| FR-IMG-02 | MUST          | Foto cover.     | Satu foto ditetapkan sebagai cover; jika belum ditentukan, sistem memilih foto urutan pertama.                                    |
| FR-IMG-03 | MUST          | Urutan foto.    | Admin dapat mengubah urutan; storefront menampilkan gambar mengikuti sort_order.                                                  |
| FR-IMG-04 | MUST          | Hapus foto.     | Admin dapat menghapus foto; metadata dan objek Storage dihapus secara konsisten, dengan penanganan jika salah satu langkah gagal. |
| FR-IMG-05 | MUST          | Validasi file.  | File harus berupa image/jpeg, image/png, atau image/webp; tipe file divalidasi client dan batas Storage.                          |
| FR-IMG-06 | SHOULD        | Preview upload. | Admin melihat preview sebelum/sesudah upload dan dapat membatalkan item yang salah.                                               |

## 9.5 Kategori dan Pengaturan Toko

| **ID**    | **Prioritas** | **Kebutuhan**         | **Kriteria Penerimaan**                                                                                      |
|-----------|---------------|-----------------------|--------------------------------------------------------------------------------------------------------------|
| FR-CAT-01 | MUST          | CRUD kategori.        | Admin dapat menambah dan mengedit nama, slug, deskripsi, dan urutan kategori.                                |
| FR-CAT-02 | MUST          | Nonaktifkan kategori. | Kategori nonaktif tidak muncul pada filter publik; produk lama tetap menyimpan referensi kategori.           |
| FR-CAT-03 | MUST          | Validasi kategori.    | Slug kategori unik; kategori yang masih digunakan tidak dihapus permanen tanpa penanganan produk terkait.    |
| FR-SET-01 | MUST          | Pengaturan toko.      | Admin dapat mengubah nama toko, nomor WhatsApp, deskripsi singkat, dan tautan sosial.                        |
| FR-SET-02 | MUST          | Nomor WhatsApp valid. | Nomor dinormalisasi ke format internasional tanpa simbol; URL wa.me dibentuk dari nomor yang tervalidasi.    |
| FR-SET-03 | MUST          | Informasi publik.     | Storefront menampilkan pengaturan yang boleh dipublikasikan; data internal tidak ikut dikirim ke pengunjung. |

## 9.6 PWA dan Sistem

| **ID**    | **Prioritas** | **Kebutuhan**       | **Kriteria Penerimaan**                                                                                                                      |
|-----------|---------------|---------------------|----------------------------------------------------------------------------------------------------------------------------------------------|
| FR-PWA-01 | MUST          | Manifest PWA.       | Manifest berisi name, short_name, start_url, scope, display, theme_color, background_color, dan icon ukuran sesuai panduan.                  |
| FR-PWA-02 | MUST          | Service worker.     | Service worker terdaftar pada build production; tidak mengganggu development dan menangani update dengan aman.                               |
| FR-PWA-03 | MUST          | Installability.     | Browser yang mendukung dapat menawarkan instalasi; aplikasi memiliki ikon dan mode display yang sesuai.                                      |
| FR-PWA-04 | MUST          | Offline fallback.   | Saat offline, app shell/fallback dapat dibuka dan menjelaskan keterbatasan data terkini.                                                     |
| FR-PWA-05 | MUST          | Update aplikasi.    | Versi service worker baru dapat diperbarui tanpa membuat pengguna terjebak pada aset lama; mekanisme notifikasi update tersedia bila sesuai. |
| FR-SYS-01 | MUST          | Error boundary.     | Kesalahan render tak tertangani menghasilkan fallback yang informatif, bukan layar putih kosong.                                             |
| FR-SYS-02 | MUST          | Environment config. | URL dan publishable key Supabase dibaca dari environment; secret key tidak pernah dikirim ke bundle browser.                                 |

# 10. Aturan Bisnis

| **Kode** | **Aturan**                                                                                                                                                                                                                    |
|----------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| BR-01    | Setiap produk harus memiliki nama, slug unik, harga, kondisi, kategori (kecuali keputusan produk membolehkan kategori kosong), publication_status, dan availability_status.                                                   |
| BR-02    | Harga disimpan sebagai integer dalam satuan Rupiah (IDR), bukan string berformat; format ribuan dan simbol Rp hanya diterapkan pada UI.                                                                                       |
| BR-03    | Produk draft dan archived tidak boleh terlihat oleh pengunjung anonim.                                                                                                                                                        |
| BR-04    | Produk published boleh terlihat meskipun statusnya reserved atau sold agar tautan dan riwayat katalog tidak hilang; label status harus tampak jelas. Pemilik dapat memutuskan untuk menyembunyikan sold pada katalog default. |
| BR-05    | Produk preloved default diasumsikan barang unik dengan kuantitas satu. Status sold tidak dapat otomatis dibatalkan tanpa tindakan admin.                                                                                      |
| BR-06    | Status publikasi (draft/published/archived) berbeda dari status ketersediaan (available/reserved/sold); keduanya tidak boleh digabung menjadi satu kolom.                                                                     |
| BR-07    | Nomor WhatsApp disimpan dengan kode negara dan angka saja, contoh 62812xxxxxxx. Tautan wa.me menggunakan format tersebut.                                                                                                     |
| BR-08    | Pesan WhatsApp berisi nama produk, harga, dan URL detail. Aplikasi tidak boleh mengirim pesan secara otomatis.                                                                                                                |
| BR-09    | Semua perubahan data produk hanya dapat dilakukan oleh admin yang terautentikasi dan lolos RLS.                                                                                                                               |
| BR-10    | Foto produk yang direferensikan pada halaman publik harus berada di bucket produk dan memiliki metadata produk terkait.                                                                                                       |
| BR-11    | Kategori yang digunakan oleh produk tidak boleh dihapus secara cascade tanpa keputusan eksplisit; lebih aman dinonaktifkan atau produk dipindahkan terlebih dahulu.                                                           |
| BR-12    | Jika upload gambar gagal, produk tidak boleh menampilkan referensi objek yang tidak berhasil diunggah.                                                                                                                        |
| BR-13    | Jika penghapusan objek Storage gagal setelah metadata dihapus (atau sebaliknya), operasi dicatat/ditangani agar orphan object dapat dibersihkan melalui prosedur admin.                                                       |
| BR-14    | Semua waktu database disimpan dalam timestamptz (UTC); UI menampilkan tanggal sesuai zona waktu perangkat atau zona waktu toko yang ditetapkan.                                                                               |
| BR-15    | Pembaruan konten publik harus memicu invalidasi cache TanStack Query untuk data terkait.                                                                                                                                      |

# 11. Kebutuhan Konten dan Pengelolaan Produk

## 11.1 Field Produk

| **Field**               | **Wajib?** | **Contoh / Aturan**                           | **Catatan**                                                                            |
|-------------------------|------------|-----------------------------------------------|----------------------------------------------------------------------------------------|
| name                    | Ya         | Kemeja linen putih                            | Nama singkat, deskriptif.                                                              |
| slug                    | Ya         | kemeja-linen-putih                            | Unik, lowercase, hyphen; dapat dibuat otomatis dari nama dan diedit bila diperlukan.   |
| description             | Ya         | Deskripsi bahan, detail, dan catatan kondisi. | Hindari deskripsi ambigu.                                                              |
| price                   | Ya         | 125000                                        | Integer Rupiah, lebih dari atau sama dengan nol; kebijakan harga nol perlu ditetapkan. |
| condition               | Ya         | like_new / good / fair                        | Gunakan label bahasa Indonesia di UI.                                                  |
| category_id             | Disarankan | Pakaian / Aksesori                            | Referensi ke categories.                                                               |
| brand                   | Tidak      | Uniqlo                                        | Opsional jika merek diketahui.                                                         |
| size                    | Tidak      | M / 27 / 38                                   | Format fleksibel sesuai kategori.                                                      |
| color                   | Tidak      | Cream                                         | Opsional.                                                                              |
| material                | Tidak      | Cotton / leather                              | Opsional.                                                                              |
| measurements            | Tidak      | Lebar dada 52 cm                              | Teks atau JSON terstruktur; pilih satu pendekatan saat implementasi.                   |
| publication_status      | Ya         | draft / published / archived                  | Kontrol visibilitas.                                                                   |
| availability_status     | Ya         | available / reserved / sold                   | Status ketersediaan.                                                                   |
| is_featured             | Tidak      | true/false                                    | Untuk produk unggulan; default false.                                                  |
| created_at / updated_at | Otomatis   | Timestamp                                     | Dikelola database/trigger.                                                             |

## 11.2 Standar Foto

- Foto cover memperlihatkan barang secara jelas dan menjadi gambar utama pada kartu produk.

- Sediakan foto tambahan untuk detail bahan, label ukuran, cacat/minor defect, dan tampilan sisi lain bila relevan.

- Gunakan pencahayaan konsisten, latar sederhana, dan framing yang tidak memotong bagian penting barang.

- Foto harus menggambarkan kondisi aktual. Cacat, noda, atau kekurangan perlu diperlihatkan dan dijelaskan.

- Rekomendasi teknis awal: gambar WebP/JPEG, sisi panjang sekitar 1200–1600 px, dan ukuran file dioptimalkan sebelum upload. Batas file final ditetapkan pada implementasi berdasarkan kuota dan kualitas visual.

- Setiap foto memiliki alt text singkat yang menjelaskan isi visual, misalnya “Tampak depan kemeja linen putih”.

## 11.3 Taksonomi Kondisi Barang

| **Nilai DB** | **Label UI** | **Definisi Operasional**                                                                         |
|--------------|--------------|--------------------------------------------------------------------------------------------------|
| like_new     | Seperti Baru | Tidak terlihat kerusakan berarti; penggunaan sangat minim; tetap jelaskan detail yang diketahui. |
| good         | Bagus        | Terdapat tanda pemakaian wajar, tetapi fungsi dan tampilan masih baik.                           |
| fair         | Layak Pakai  | Ada kekurangan atau bekas pemakaian yang jelas dan harus disebutkan/difoto.                      |

# 12. UX, UI, dan Design System

## 12.1 Arah Visual

Arah visual utama adalah putih bersih, rapi, modern, minimalis, dan berfokus pada foto produk. Interface tidak boleh terasa seperti dashboard template yang padat. Ruang kosong, hierarki tipografi, grid produk, serta konsistensi komponen menjadi pembeda kualitas.

| **Elemen**        | **Rekomendasi Baseline**                                                    |
|-------------------|-----------------------------------------------------------------------------|
| Warna latar utama | \#FFFFFF                                                                    |
| Surface sekunder  | \#F8FAFC atau abu sangat muda                                               |
| Teks utama        | \#111827                                                                    |
| Teks sekunder     | \#667085                                                                    |
| Border            | \#E5E7EB                                                                    |
| Warna aksi        | Satu warna aksen yang konsisten; final mengikuti identitas brand.           |
| Tipografi         | Plus Jakarta Sans atau sans-serif modern dengan fallback system sans-serif. |
| Radius            | Kartu dan input 10–16 px; tombol 8–12 px; konsisten.                        |
| Shadow            | Sangat halus dan jarang digunakan; prioritaskan border dan spacing.         |
| Ikon              | Satu keluarga ikon outline yang konsisten; jangan mencampur banyak gaya.    |

## 12.2 Layout dan Grid

- Mobile: 2 kolom produk untuk layar yang cukup lebar; 1 kolom bila kepadatan konten menuntutnya. Pastikan nama/harga tidak terpotong secara membingungkan.

- Tablet: 2–3 kolom sesuai lebar efektif.

- Desktop: 3–4 kolom katalog dengan max-width konten agar foto tidak terlalu besar.

- Detail produk: galeri dan informasi berada berdampingan pada desktop; tersusun vertikal pada mobile.

- Dashboard admin: tabel pada desktop dan kartu/list pada layar sempit bila tabel tidak dapat dipakai dengan nyaman.

## 12.3 Komponen UI Inti

| **Komponen**         | **Perilaku / State**                                                                       |
|----------------------|--------------------------------------------------------------------------------------------|
| Header / navigation  | Default, mobile menu open, scrolled (bila sticky), focus state.                            |
| Product card         | Default, hover, focus, sold/reserved badge, image fallback.                                |
| Product gallery      | Cover, thumbnail selected, loading, broken image fallback.                                 |
| Filter controls      | Default, active, clear all, no-result.                                                     |
| Button               | Primary, secondary, subtle, disabled, loading, focus-visible.                              |
| Form field           | Default, focus, invalid, helper text, disabled.                                            |
| Toast / alert        | Success, warning, error; pesan dapat dipahami dan tidak hanya mengandalkan warna.          |
| Modal / confirmation | Open, close, keyboard focus management, destructive action confirmation.                   |
| Skeleton             | Dipakai untuk loading konten yang bentuknya sudah diketahui.                               |
| Empty state          | Tidak ada produk, pencarian tidak ditemukan, belum ada kategori, belum ada data dashboard. |

## 12.4 Aksesibilitas

- Target minimal WCAG 2.2 AA untuk kontras, fokus keyboard, label input, dan struktur heading.

- Semua gambar informatif memiliki alt text; gambar dekoratif menggunakan alt kosong.

- Semua aksi dapat dioperasikan dengan keyboard dan memiliki focus-visible yang jelas.

- Status available/reserved/sold ditampilkan dengan teks, bukan warna saja.

- Kontrol sentuh memiliki area interaksi memadai dan jarak antaraksi untuk menghindari salah tekan.

- Hormati prefers-reduced-motion; animasi tidak boleh menghambat interaksi.

- Dialog harus mengelola fokus, dapat ditutup dengan Escape bila sesuai, dan mengembalikan fokus ke pemicu.

## 12.5 Microcopy dan Bahasa

Gunakan bahasa Indonesia yang ramah, ringkas, dan konsisten. Contoh label: “Tersedia”, “Dipesan”, “Terjual”, “Kondisi barang”, “Tanya via WhatsApp”, “Belum ada produk”, dan “Coba kata kunci lain”. Hindari istilah teknis seperti API, query, atau bucket pada antarmuka pembeli.

# 13. Arsitektur Teknis

## 13.1 Stack yang Disetujui

| **Lapisan**      | **Teknologi**                                                 | **Peran**                                                         |
|------------------|---------------------------------------------------------------|-------------------------------------------------------------------|
| Frontend         | React + Vite + TypeScript                                     | SPA/PWA, komponen, halaman, dan state UI.                         |
| Styling          | Tailwind CSS                                                  | Utility styling, responsive layout, design tokens.                |
| Routing          | React Router                                                  | Navigasi publik dan admin serta route protection UI.              |
| Server state     | TanStack Query                                                | Fetching, cache, retry, invalidation, loading/error state.        |
| Backend SDK      | @supabase/supabase-js                                         | Auth, database Data API, Storage, Realtime bila diperlukan.       |
| Backend platform | Supabase                                                      | PostgreSQL, Auth, Storage, RLS, fungsi server-side opsional.      |
| PWA              | vite-plugin-pwa                                               | Web manifest, service worker, precaching dan runtime caching.     |
| Hosting          | Vercel                                                        | Build dan hosting frontend, preview deployments, routing rewrite. |
| Testing          | Vitest, React Testing Library, Playwright, Supabase CLI/pgTAP | Unit/component, end-to-end, dan pengujian kebijakan database.     |

## 13.2 Diagram Arsitektur Konseptual

> **Alur utama**
>
> Browser (React PWA) → Supabase JS SDK → Supabase Auth / Data API / Storage → PostgreSQL dengan RLS. Vercel hanya menyajikan aset frontend dan menangani route SPA. Supabase Edge Functions digunakan hanya untuk logika server-side yang memang memerlukan lingkungan tepercaya.

Diagram komponen (konseptual):

| **Komponen**                     | **Komunikasi**                                                             | **Catatan Keamanan**                                                                  |
|----------------------------------|----------------------------------------------------------------------------|---------------------------------------------------------------------------------------|
| React storefront                 | Membaca produk published, kategori aktif, pengaturan publik, dan URL foto. | Publishable key boleh berada di browser; RLS membatasi data.                          |
| React admin                      | Login dan CRUD produk/kategori/settings serta upload Storage.              | UI route guard hanya lapisan UX; database/Storage policy tetap menjadi enforcement.   |
| Supabase Auth                    | Memvalidasi kredensial admin, mengelola sesi/token.                        | Tidak membuat sistem password atau JWT custom.                                        |
| Supabase PostgreSQL              | Menyimpan data terstruktur dan menerapkan RLS.                             | Seluruh tabel yang terekspos melalui API harus ditinjau policy-nya.                   |
| Supabase Storage                 | Menyimpan gambar produk.                                                   | Public read untuk foto katalog; write/delete hanya admin.                             |
| Vercel                           | Menyajikan build Vite dan rewrites SPA.                                    | Environment hanya memuat nilai publik frontend; rahasia tidak dimasukkan ke VITE\_\*. |
| Supabase Edge Functions (future) | Menjalankan proses tepercaya seperti webhook atau integrasi secret.        | Validasi caller, input, rate limit, dan secret dilakukan server-side.                 |

## 13.3 Pola Integrasi Data

- Buat satu Supabase client instance pada layer lib/supabase/client.ts.

- Pisahkan pemanggilan Supabase ke modul services/repositories; komponen UI tidak berisi query kompleks.

- Gunakan TanStack Query untuk query katalog, detail produk, kategori, dashboard, dan pengaturan.

- Gunakan query key terstruktur, misalnya \["products", filters\], \["product", slug\], \["categories"\], \["store-settings"\].

- Setelah mutation berhasil, invalidate query yang relevan; hindari memanipulasi cache secara tidak konsisten.

- Gunakan pagination server-side untuk katalog/admin jika daftar tumbuh; jangan mengambil seluruh tabel tanpa batas.

- Validasi input di client untuk UX dan di database untuk integritas. Untuk tindakan sensitif, validasi ulang di lingkungan server-side bila dibutuhkan.

## 13.4 Struktur Folder yang Direkomendasikan

Struktur berikut adalah baseline, bukan batasan wajib. Penamaan folder dapat disesuaikan, tetapi pemisahan domain publik/admin, UI, dan akses data sebaiknya dipertahankan.

> src/
> app/
> router.tsx
> providers.tsx
> components/
> ui/ \# button, input, dialog, badge, skeleton
> layout/ \# public header/footer, admin shell
> products/ \# product card, gallery, status badge
> features/
> auth/
> catalog/
> products/
> categories/
> store-settings/
> dashboard/
> pages/
> public/
> admin/
> services/
> products.service.ts
> categories.service.ts
> storage.service.ts
> hooks/
> lib/
> supabase/client.ts
> query-client.ts
> formatters.ts
> validators/
> types/
> styles/
> assets/
> public/
> icons/
> manifest assets (generated/configured by PWA tooling)
> supabase/
> migrations/
> tests/

## 13.5 Pilihan Library Tambahan (Disarankan, Tidak Wajib)

| **Library**                       | **Kegunaan**                            | **Status**                                           |
|-----------------------------------|-----------------------------------------|------------------------------------------------------|
| React Hook Form + Zod             | Pengelolaan form dan schema validation. | Disarankan bila form produk/settings cukup kompleks. |
| lucide-react                      | Ikon UI konsisten.                      | Opsional.                                            |
| date-fns                          | Format tanggal bila diperlukan.         | Opsional.                                            |
| Sonner atau komponen toast setara | Feedback aksi.                          | Opsional; satu solusi saja.                          |
| Vitest + Testing Library          | Unit dan component test.                | Disarankan.                                          |
| Playwright                        | End-to-end testing browser.             | Disarankan untuk smoke test alur utama.              |
| Supabase CLI + pgTAP              | Migrasi dan pengujian database/RLS.     | Disarankan.                                          |

# 14. Rancangan Database Supabase

## 14.1 Prinsip Data

- Gunakan UUID sebagai primary key untuk entitas utama.

- Gunakan timestamptz untuk created_at, updated_at, published_at.

- Harga disimpan sebagai bigint/integer dalam IDR; hindari floating point.

- Gunakan CHECK constraint atau enum untuk nilai status yang terbatas.

- Gunakan foreign key dan index untuk query yang sering dilakukan.

- Pisahkan status publikasi dari status ketersediaan.

- Jalankan perubahan skema melalui migration yang tersimpan di repository, bukan perubahan manual yang tidak terdokumentasi.

## 14.2 Entitas MVP

| **Tabel**           | **Kolom Inti**                                                                                                                                                                                     | **Relasi / Keterangan**                                                                      |
|---------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------|
| categories          | id, name, slug, description, sort_order, is_active, created_at, updated_at                                                                                                                         | Satu kategori memiliki banyak produk.                                                        |
| products            | id, category_id, name, slug, description, price, condition, brand, size, color, material, measurements, publication_status, availability_status, is_featured, created_at, updated_at, published_at | Produk memiliki banyak foto; kategori dapat nullable hanya jika kebijakan final mengizinkan. |
| product_images      | id, product_id, storage_path, alt_text, sort_order, is_cover, created_at                                                                                                                           | Foreign key product_id → products.id; storage_path merujuk objek di bucket.                  |
| store_settings      | id, store_name, short_description, whatsapp_number, instagram_url, tiktok_url, contact_email, updated_at                                                                                           | Satu record konfigurasi publik toko (singleton).                                             |
| private.admin_users | user_id, created_at, created_by                                                                                                                                                                    | Daftar user_id yang memiliki hak admin; schema private tidak diekspos ke client API.         |

## 14.3 Relasi Data

> **Relasi utama**
>
> categories (1) ── (N) products; products (1) ── (N) product_images; store_settings (1) berisi konfigurasi toko; private.admin_users (N) mengotorisasi user Supabase Auth. Data order tidak dibuat pada MVP karena transaksi berlangsung di WhatsApp.

## 14.4 Kamus Data: products

| **Kolom**                       | **Tipe (rekomendasi)** | **Constraint / Default**                                                              |
|---------------------------------|------------------------|---------------------------------------------------------------------------------------|
| id                              | uuid                   | PRIMARY KEY; gen_random_uuid().                                                       |
| category_id                     | uuid                   | FK ke categories; ON DELETE RESTRICT/SET NULL sesuai keputusan kategori.              |
| name                            | text                   | NOT NULL; panjang dibatasi aplikasi dan database.                                     |
| slug                            | text                   | NOT NULL UNIQUE; lowercase dan hyphen.                                                |
| description                     | text                   | NOT NULL; boleh memiliki batas panjang.                                               |
| price                           | bigint                 | NOT NULL; CHECK price \>= 0.                                                          |
| condition                       | text                   | CHECK IN (like_new, good, fair).                                                      |
| brand / size / color / material | text                   | Nullable.                                                                             |
| measurements                    | text atau jsonb        | Nullable; pilih satu format konsisten.                                                |
| publication_status              | text                   | NOT NULL DEFAULT draft; CHECK draft/published/archived.                               |
| availability_status             | text                   | NOT NULL DEFAULT available; CHECK available/reserved/sold.                            |
| is_featured                     | boolean                | NOT NULL DEFAULT false.                                                               |
| published_at                    | timestamptz            | Nullable; diisi saat pertama kali dipublikasikan atau publish ulang sesuai keputusan. |
| created_at / updated_at         | timestamptz            | NOT NULL DEFAULT now(); updated_at diperbarui melalui trigger.                        |

## 14.5 Kamus Data: product_images

| **Kolom**    | **Tipe**    | **Aturan**                                              |
|--------------|-------------|---------------------------------------------------------|
| id           | uuid        | Primary key.                                            |
| product_id   | uuid        | NOT NULL, FK products.id ON DELETE CASCADE.             |
| storage_path | text        | NOT NULL UNIQUE; path objek di bucket product-images.   |
| alt_text     | text        | Disarankan; deskripsi singkat gambar.                   |
| sort_order   | integer     | NOT NULL DEFAULT 0; urutan kecil tampil lebih dahulu.   |
| is_cover     | boolean     | NOT NULL DEFAULT false; idealnya satu cover per produk. |
| created_at   | timestamptz | NOT NULL DEFAULT now().                                 |

## 14.6 Index dan Query

- UNIQUE index pada products.slug dan categories.slug.

- Index products(publication_status, published_at DESC) untuk katalog terbaru.

- Index products(category_id, publication_status) untuk halaman kategori.

- Index products(availability_status, publication_status) untuk filter ketersediaan.

- Index product_images(product_id, sort_order) untuk galeri produk.

- Pertimbangkan GIN/trigram/full-text search hanya jika pencarian sederhana dengan ilike tidak lagi memadai.

## 14.7 Storage

| **Item**         | **Ketentuan**                                                                                                        |
|------------------|----------------------------------------------------------------------------------------------------------------------|
| Bucket           | product-images                                                                                                       |
| Visibilitas baca | Public read untuk gambar produk yang memang ditampilkan ke publik.                                                   |
| Penulisan        | Hanya admin melalui policy Storage yang memeriksa helper admin.                                                      |
| Path             | products/{product_id}/{random-or-unique-filename}.{ext}; jangan menggunakan nama file mentah sebagai identitas unik. |
| Validasi         | Izinkan image/jpeg, image/png, image/webp; batas ukuran disetel pada bucket dan UI.                                  |
| Penghapusan      | Pastikan metadata product_images dan objek Storage diproses konsisten; sediakan prosedur pembersihan orphan file.    |

# 15. Keamanan, Privasi, dan Hak Akses

## 15.1 Prinsip Keamanan

- Anggap seluruh kode dan request browser sebagai input yang dapat dimodifikasi pengguna.

- RLS adalah enforcement utama untuk data yang diekspos melalui Supabase API; route guard React hanya untuk UX.

- Publishable key boleh berada di frontend, tetapi secret/service key tidak boleh masuk ke VITE\_\* atau bundle browser.

- Tidak ada public sign-up untuk admin. Buat admin melalui dashboard atau proses provisioning tepercaya dan masukkan identitasnya ke daftar admin.

- Validasi data harus dilakukan di client untuk feedback cepat dan di database/server untuk integritas/keamanan.

- Batasi hak akses tabel, schema, bucket, dan function sesuai kebutuhan minimum.

## 15.2 Matriks Hak Akses

| **Resource**                  | **Anon (pengunjung)**                  | **Authenticated non-admin** | **Admin**                                                     |
|-------------------------------|----------------------------------------|-----------------------------|---------------------------------------------------------------|
| products SELECT               | Published saja                         | Published saja              | Semua produk                                                  |
| products INSERT/UPDATE/DELETE | Tidak boleh                            | Tidak boleh                 | Boleh                                                         |
| categories SELECT             | Kategori aktif saja                    | Kategori aktif saja         | Semua kategori                                                |
| categories WRITE              | Tidak boleh                            | Tidak boleh                 | Boleh                                                         |
| product_images SELECT         | Foto publik                            | Foto publik                 | Semua metadata/foto sesuai kebutuhan                          |
| product_images WRITE/DELETE   | Tidak boleh                            | Tidak boleh                 | Boleh                                                         |
| store_settings SELECT         | Field publik saja                      | Field publik saja           | Dapat membaca data sesuai kebutuhan                           |
| store_settings UPDATE         | Tidak boleh                            | Tidak boleh                 | Boleh                                                         |
| private.admin_users           | Tidak dapat diakses melalui API publik | Tidak dapat diakses         | Dikelola melalui prosedur tepercaya; bukan CRUD browser biasa |

## 15.3 Kebijakan RLS yang Harus Dibuat

- Aktifkan RLS pada seluruh tabel yang dapat diakses melalui Data API.

- Policy SELECT products untuk anon/authenticated hanya mengembalikan publication_status = published. Admin dapat membaca semua status melalui helper is_admin().

- Policy INSERT/UPDATE/DELETE products hanya untuk admin.

- Policy SELECT categories hanya untuk kategori aktif bagi publik; admin dapat melihat seluruh kategori.

- Policy write pada categories, product_images, dan store_settings hanya untuk admin.

- Policy Storage SELECT mengizinkan baca objek publik pada bucket product-images; INSERT/UPDATE/DELETE hanya admin.

- Simpan daftar admin pada schema private atau sumber otorisasi yang tidak dapat diubah sendiri oleh client.

- Jika memakai helper SECURITY DEFINER seperti is_admin(), tetapkan search_path dengan aman, batasi EXECUTE, dan uji terhadap eskalasi hak akses.

## 15.4 Auth dan Sesi

Gunakan Supabase Auth melalui @supabase/supabase-js. Pada React SPA, sesi client secara default dipersistenkan oleh SDK di storage browser. Ini bukan HttpOnly Cookie. Karena desain MVP tidak menggunakan backend SSR, jangan menambahkan sistem cookie/JWT custom tanpa kebutuhan arsitektural yang jelas. Kurangi risiko XSS melalui sanitasi konten, hindari rendering HTML mentah, gunakan dependency yang terawat, dan terapkan Content Security Policy sesuai konfigurasi hosting.

## 15.5 Privasi

- Pembeli tidak diminta memasukkan nama, alamat, email, atau nomor telepon untuk melihat katalog.

- Klik WhatsApp membuka aplikasi/website pihak ketiga; pengguna mengirim data kepada penjual atas tindakan mereka sendiri.

- Jangan menyimpan isi percakapan WhatsApp atau data pribadi pembeli pada MVP.

- Sediakan kebijakan privasi yang menjelaskan data teknis, cookies/local storage, analitik (jika ada), dan kontak pemilik.

- Hindari mengumpulkan analitik yang mengidentifikasi pengguna secara berlebihan.

- Tetapkan prosedur pemeliharaan, backup, dan penghapusan data yang tidak lagi diperlukan.

## 15.6 Keamanan Operasional

- Gunakan environment terpisah untuk development, preview/staging, dan production bila memungkinkan.

- Batasi akses dashboard Supabase dan Vercel kepada pemilik/developer yang berwenang.

- Aktifkan MFA untuk akun pemilik dan akun penyedia layanan bila tersedia.

- Jangan commit .env, token, secret, atau kredensial ke repository.

- Review policy RLS setiap kali tabel/kolom baru ditambahkan.

- Rotasi secret jika terjadi paparan dan periksa log aktivitas terkait.

# 16. Persyaratan PWA dan Offline

## 16.1 Tujuan PWA

PWA harus dapat dipasang pada browser yang mendukung, memiliki identitas aplikasi yang jelas, membuka app shell dengan pengalaman konsisten, dan memberikan fallback saat jaringan tidak tersedia. Offline bukan berarti seluruh data katalog selalu tersedia atau semua operasi admin dapat dilakukan tanpa koneksi.

## 16.2 Manifest dan Aset

- Nama aplikasi, short_name, start_url, scope, display=standalone, theme_color, dan background_color ditetapkan.

- Sediakan icon ukuran yang dibutuhkan browser, termasuk icon maskable jika digunakan.

- Gunakan splash/background yang sesuai dengan identitas visual putih bersih.

- Pastikan manifest dan icon dapat diakses dari production deployment.

## 16.3 Strategi Cache

| **Jenis Resource**              | **Strategi Rekomendasi**                                               | **Catatan**                                                                                                                   |
|---------------------------------|------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------|
| HTML/app shell dan build assets | Precache / cache-first untuk aset ber-hash.                            | Pastikan mekanisme update service worker tidak menyimpan HTML lama terlalu lama.                                              |
| Font dan ikon statis            | Cache-first dengan versi aset.                                         | Utamakan font lokal/subset atau strategi yang tidak menghambat render.                                                        |
| Katalog produk                  | Network-first atau stale-while-revalidate yang dibatasi.               | Data harga/status harus diperbarui ketika online; beri indikator jika data berasal dari cache.                                |
| Foto produk                     | Cache-first atau stale-while-revalidate dengan batas ukuran/kapasitas. | Perlu strategi expiry dan batas cache agar storage perangkat tidak tumbuh tanpa kontrol.                                      |
| Mutasi admin                    | Network-only.                                                          | Jangan mengantrekan CRUD offline pada MVP; tampilkan pesan offline dan jangan menyatakan sukses sebelum server mengonfirmasi. |
| Auth/admin response             | Network-first / tidak diprecache.                                      | Hindari meng-cache respons sensitif admin secara publik.                                                                      |

## 16.4 Perilaku Offline

- Jika pengguna offline dan membuka app shell, tampilkan halaman offline yang menjelaskan koneksi tidak tersedia.

- Jika produk pernah dibuka dan data tersedia dari cache, tampilkan sebagai data terakhir tersimpan dengan penanda “mungkin belum terbaru”.

- Jangan tampilkan status available seolah real-time bila data berasal dari cache lama.

- Tombol WhatsApp memerlukan koneksi untuk mengirim pesan, meskipun aplikasi WhatsApp mungkin dapat dibuka.

- Admin tidak dapat menyimpan perubahan produk, kategori, atau pengaturan ketika offline.

- Saat online kembali, pengguna dapat melakukan refresh atau aplikasi melakukan revalidation sesuai kebijakan cache.

## 16.5 Update Service Worker

Gunakan mekanisme notifikasi update yang tidak mengejutkan pengguna. Bila ada versi baru, tampilkan pesan “Pembaruan tersedia” dengan opsi muat ulang. Hindari memaksa reload saat pengguna sedang mengisi form admin. Uji proses update pada dua deployment berturut-turut dan periksa bahwa asset lama tidak tertinggal dalam cache.

# 17. Persyaratan Nonfungsional

| **ID**        | **Kategori**    | **Persyaratan**                                                                                                                                                                    |
|---------------|-----------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| NFR-PERF-01   | Performa        | Halaman katalog dan detail harus tetap responsif pada jaringan mobile yang umum; gunakan image resize/compression dan lazy loading.                                                |
| NFR-PERF-02   | Performa        | Target Core Web Vitals untuk halaman publik: LCP ≤ 2,5 detik, INP ≤ 200 ms, CLS ≤ 0,1 pada persentil ke-75 ketika data pengukuran tersedia.                                        |
| NFR-RESP-01   | Responsif       | Layout usable pada lebar 360 px sampai desktop; tidak ada horizontal scrolling yang tidak disengaja.                                                                               |
| NFR-SEC-01    | Keamanan        | Semua operasi tulis dan data admin dilindungi RLS dan Auth; secret key tidak pernah berada di client.                                                                              |
| NFR-SEC-02    | Keamanan        | Input, URL, file upload, dan rich text (jika ada) divalidasi; tidak menggunakan dangerouslySetInnerHTML untuk konten pengguna.                                                     |
| NFR-A11Y-01   | Aksesibilitas   | Kontras, heading, label, keyboard, focus, alt text, dan pesan status memenuhi target WCAG 2.2 AA sejauh komponen yang digunakan.                                                   |
| NFR-REL-01    | Keandalan       | Kegagalan jaringan menampilkan error/retry yang jelas; data tidak dinyatakan tersimpan sebelum konfirmasi server.                                                                  |
| NFR-MAINT-01  | Maintainability | Query Supabase, komponen UI, validasi, dan domain feature dipisahkan; migration tersimpan di Git.                                                                                  |
| NFR-COMP-01   | Kompatibilitas  | Mendukung dua versi mayor terbaru browser utama berbasis Chromium, Safari iOS, dan Firefox desktop sejauh API PWA didukung.                                                        |
| NFR-SEO-01    | Discoverability | Setiap halaman publik memiliki title, description, canonical URL bila sesuai, dan metadata share. Crawling SEO mendalam perlu dievaluasi karena SPA Vite tidak SSR secara default. |
| NFR-OBS-01    | Observability   | Error produksi dapat ditelusuri melalui log/monitoring tanpa mencatat password, token, atau data sensitif.                                                                         |
| NFR-BACKUP-01 | Pemulihan       | Kebijakan backup database dan prosedur restore ditetapkan sebelum data produksi menjadi kritis.                                                                                    |

# 18. Kondisi UI, Validasi, dan Penanganan Error

## 18.1 State Standar

| **State**    | **Perilaku yang Diharapkan**                                                                                   |
|--------------|----------------------------------------------------------------------------------------------------------------|
| Loading      | Gunakan skeleton untuk area katalog/kartu; tombol aksi menampilkan indikator dan tidak dapat dikirim berulang. |
| Success      | Tampilkan toast/feedback singkat; perbarui data yang relevan.                                                  |
| Empty        | Berikan penjelasan dan tindakan berikutnya, misalnya hapus filter atau tambah produk.                          |
| Error        | Gunakan pesan manusiawi, kode internal tidak perlu ditampilkan; sediakan coba lagi bila aman.                  |
| Unauthorized | Arahkan ke login atau tampilkan akses ditolak; jangan render data admin.                                       |
| Offline      | Tampilkan indikator koneksi dan nonaktifkan operasi tulis.                                                     |
| Stale data   | Berikan penanda bahwa data mungkin belum terbaru dan sediakan refresh.                                         |

## 18.2 Validasi Form Produk

| **Field** | **Validasi Minimal**                                               | **Contoh Pesan**                                            |
|-----------|--------------------------------------------------------------------|-------------------------------------------------------------|
| Nama      | Wajib; trim whitespace; panjang wajar.                             | Nama produk wajib diisi.                                    |
| Slug      | Wajib; lowercase, angka/hyphen; unik.                              | Slug sudah digunakan. Coba nama lain.                       |
| Harga     | Wajib; angka bulat; nilai tidak negatif; sesuai batas produk.      | Masukkan harga dalam Rupiah yang valid.                     |
| Deskripsi | Wajib; trim; panjang maksimum ditetapkan.                          | Deskripsi produk wajib diisi.                               |
| Kondisi   | Harus salah satu nilai yang didukung.                              | Pilih kondisi barang.                                       |
| Kategori  | Harus merujuk kategori aktif atau aturan admin.                    | Pilih kategori yang tersedia.                               |
| Foto      | Tipe image yang diizinkan; batas file; jumlah maksimum ditentukan. | Format foto belum didukung atau ukuran terlalu besar.       |
| WhatsApp  | Hanya nomor valid dengan country code.                             | Masukkan nomor WhatsApp dengan kode negara, misalnya 62812… |

## 18.3 Error Mapping

- Unique constraint: tampilkan bahwa slug/nama unik telah digunakan dan minta admin mengganti.

- RLS/permission denied: tampilkan akses tidak memadai; jangan mencoba menembus policy melalui client.

- Storage upload failure: pertahankan input form, tampilkan file yang gagal, dan izinkan retry.

- Network timeout: jangan menandai operasi berhasil; tampilkan coba lagi setelah koneksi pulih.

- Session expired: hentikan operasi tulis, perbarui sesi atau arahkan admin login ulang.

# 19. Analitik dan Indikator Keberhasilan

## 19.1 Pengukuran Minimum

MVP dapat dimulai tanpa analytics pihak ketiga. Jika pemilik memerlukan pengukuran, gunakan event agregat yang tidak mengumpulkan percakapan atau data pribadi pembeli.

| **Event**               | **Properti yang Diizinkan**                                              | **Tujuan**                                    |
|-------------------------|--------------------------------------------------------------------------|-----------------------------------------------|
| view_catalog            | source route, filter category (opsional), timestamp agregat              | Memahami penggunaan katalog.                  |
| view_product            | product_id/slug, source, timestamp                                       | Mengetahui produk yang paling sering dilihat. |
| click_whatsapp          | product_id/slug, page context, timestamp                                 | Mengukur niat pembelian.                      |
| search_catalog          | query length atau kategori; hindari menyimpan teks sensitif tanpa alasan | Memahami pola pencarian.                      |
| admin_product_published | product_id, status, timestamp; admin id hanya bila dibutuhkan            | Mengukur aktivitas operasional.               |

## 19.2 Prinsip Pengukuran

- Jangan menyimpulkan klik WhatsApp sama dengan pembelian; klik hanya indikator niat.

- Jika analytics diaktifkan, jelaskan pada kebijakan privasi dan patuhi aturan consent yang berlaku.

- Simpan event minimum dan tetapkan retensi data.

- Jangan menyimpan nomor telepon pembeli, isi pesan WhatsApp, atau informasi sensitif.

# 20. Strategi Pengujian dan Kriteria Penerimaan

## 20.1 Level Pengujian

| **Level**      | **Tools / Metode**                            | **Cakupan**                                                                            |
|----------------|-----------------------------------------------|----------------------------------------------------------------------------------------|
| Unit           | Vitest                                        | Formatter harga, slug generation, validasi, WhatsApp URL builder, status mapping.      |
| Component      | React Testing Library                         | Form, tombol, filter, product card, loading/empty/error state.                         |
| Integration    | Supabase local/dev project                    | CRUD, upload, Auth, query, invalidation, serta pembacaan sesuai RLS.                   |
| RLS / Database | Supabase CLI + pgTAP atau SQL test terkontrol | Anon tidak dapat mengubah data; admin dapat operasi yang diizinkan; draft tidak bocor. |
| E2E            | Playwright                                    | Alur pembeli dan admin pada browser desktop/mobile viewport.                           |
| PWA            | Lighthouse + browser DevTools                 | Manifest, installability, service worker, offline fallback, cache update.              |
| Accessibility  | axe atau audit manual                         | Label, keyboard, kontras, dialog, fokus, alt text.                                     |
| Performance    | Lighthouse / Web Vitals                       | LCP, INP, CLS, ukuran image, JavaScript bundle.                                        |

## 20.2 Skenario Pengujian Penerimaan MVP

| **ID Test** | **Skenario**                                                  | **Hasil yang Diharapkan**                                                              |
|-------------|---------------------------------------------------------------|----------------------------------------------------------------------------------------|
| AT-01       | Pengunjung membuka beranda saat ada produk published.         | Beranda menampilkan produk/kategori yang dapat diakses publik.                         |
| AT-02       | Pengunjung mencoba membuka slug produk draft secara langsung. | Data produk draft tidak ditampilkan; tampilkan not found atau akses tidak tersedia.    |
| AT-03       | Pengunjung mencari produk dengan nama yang cocok.             | Hasil relevan muncul; query kosong dan no-result ditangani.                            |
| AT-04       | Pengunjung membuka detail produk dan klik WhatsApp.           | WhatsApp terbuka dengan nomor dan pesan yang benar; tidak ada pesan otomatis terkirim. |
| AT-05       | Pengunjung melihat produk reserved/sold.                      | Status terlihat jelas dan CTA mengikuti aturan status yang ditetapkan.                 |
| AT-06       | Pengunjung mencoba akses /admin.                              | Tanpa sesi diarahkan ke login.                                                         |
| AT-07       | Login dengan akun yang bukan admin.                           | Akses admin ditolak oleh policy dan halaman menampilkan pesan aman.                    |
| AT-08       | Admin login valid dan reload halaman.                         | Sesi dipulihkan, dashboard dapat digunakan.                                            |
| AT-09       | Admin membuat produk draft.                                   | Data tersimpan dan tidak muncul pada katalog publik.                                   |
| AT-10       | Admin memublikasikan produk dengan foto.                      | Produk muncul di katalog dan detail menampilkan foto sesuai urutan.                    |
| AT-11       | Admin mengubah status menjadi sold.                           | Status baru muncul setelah cache invalidation/re-fetch.                                |
| AT-12       | Admin mengunggah file non-image.                              | Upload ditolak dan pesan validasi ditampilkan.                                         |
| AT-13       | Anon mencoba INSERT/UPDATE products melalui API.              | Permintaan ditolak RLS meskipun memanggil endpoint secara langsung.                    |
| AT-14       | Pengguna membuka aplikasi saat offline.                       | App shell/offline fallback tampil; tidak menampilkan klaim data live.                  |
| AT-15       | Pengguna membuka URL detail dari tab baru atau refresh.       | Vercel mengembalikan index SPA dan React menampilkan halaman detail.                   |
| AT-16       | Service worker menerima versi baru.                           | Aplikasi dapat memperbarui aset tanpa merusak sesi/form yang sedang digunakan.         |
| AT-17       | Uji viewport smartphone.                                      | Tidak ada komponen utama tertutup, terpotong, atau overflow horizontal.                |
| AT-18       | Uji navigasi keyboard pada login, katalog, dan dialog admin.  | Semua kontrol penting dapat dijangkau dan memiliki indikator fokus.                    |

## 20.3 Definition of Done

- Kebutuhan MUST yang dipilih untuk sprint telah selesai sesuai acceptance criteria.

- Tidak ada defect blocker/critical pada alur publik, login admin, CRUD, upload, atau RLS.

- Policy RLS diuji setidaknya untuk anon, authenticated non-admin, dan admin.

- Responsive check dilakukan pada satu smartphone viewport kecil dan satu desktop viewport.

- PWA install/offline/update telah diuji pada browser target yang tersedia.

- Environment, migration, dan langkah deployment terdokumentasi.

- Tidak ada secret atau data sensitif di repository maupun bundle client.

# 21. Deployment, Operasional, dan Pemeliharaan

## 21.1 Lingkungan

| **Lingkungan**    | **Tujuan**                   | **Konfigurasi**                                                                                   |
|-------------------|------------------------------|---------------------------------------------------------------------------------------------------|
| Local             | Pengembangan dan test cepat. | Vite dev server + Supabase local atau project development; .env.local tidak di-commit.            |
| Preview / Staging | Validasi sebelum production. | Vercel preview deployment; gunakan Supabase project/environment non-production bila memungkinkan. |
| Production        | Pengguna publik.             | Vercel production domain + Supabase production project; policy, backup, dan monitoring aktif.     |

## 21.2 Environment Variables

| **Nama**                                  | **Lokasi**                                            | **Kerahasiaan**                                                                       |
|-------------------------------------------|-------------------------------------------------------|---------------------------------------------------------------------------------------|
| VITE_SUPABASE_URL                         | Frontend build env                                    | Publik; URL project.                                                                  |
| VITE_SUPABASE_PUBLISHABLE_KEY             | Frontend build env                                    | Publik; aman digunakan hanya bersama RLS dan privilege yang tepat.                    |
| SUPABASE_ACCESS_TOKEN                     | CI/Developer secret bila digunakan                    | Rahasia; tidak boleh masuk frontend.                                                  |
| SUPABASE_DB_PASSWORD                      | Secret manager / lokal aman                           | Rahasia; tidak boleh di repository atau bundle.                                       |
| SUPABASE_SECRET_KEY / service role setara | Lingkungan tepercaya saja bila benar-benar diperlukan | Sangat rahasia; melewati proteksi RLS/berprivilege tinggi; jangan gunakan di browser. |

## 21.3 Konfigurasi Vercel dan SPA

Karena React Router mengelola route pada sisi client, deployment Vite SPA membutuhkan rewrite agar permintaan langsung ke path seperti /products/slug atau /admin/products dapat mengembalikan index.html. Konfigurasi final perlu mengikuti dokumentasi Vercel dan diuji pada Preview Deployment.

{
"\$schema": "https://openapi.vercel.sh/vercel.json",
"rewrites": \[
{ "source": "/(.\*)", "destination": "/index.html" }
\]
}

## 21.4 Database Migration dan Backup

- Simpan seluruh perubahan schema, index, function, trigger, dan policy dalam folder supabase/migrations.

- Jalankan migration pada project development terlebih dahulu, kemudian preview/staging, baru production.

- Review perubahan RLS sebagai bagian wajib code review.

- Atur backup sesuai kemampuan paket Supabase yang digunakan dan tingkat pentingnya data; simpan prosedur restore tertulis.

- Uji restore secara berkala atau sebelum perubahan besar.

- Jangan mengandalkan Storage metadata saja untuk backup foto; dokumentasikan pemulihan objek Storage.

## 21.5 Pemantauan dan Support

- Periksa Vercel deployment logs ketika build atau routing gagal.

- Periksa Supabase Auth, API, database, dan Storage logs saat query/upload gagal.

- Pantau kuota database, bandwidth, storage, dan jumlah request sesuai paket layanan yang digunakan.

- Siapkan halaman kontak atau kanal support yang jelas untuk calon pembeli.

- Buat prosedur untuk mengarsipkan produk lama, memperbaiki foto, dan menangani slug yang berubah.

# 22. Tahapan Implementasi dan Rilis

| **Tahap**               | **Fokus**                                                                    | **Output / Exit Criteria**                                                    |
|-------------------------|------------------------------------------------------------------------------|-------------------------------------------------------------------------------|
| 0\. Discovery & setup   | Konfirmasi brand, nomor WhatsApp, kategori, kebijakan kondisi, domain.       | Keputusan terbuka kritis disepakati; repository, Vite, Supabase, Vercel siap. |
| 1\. Foundation          | Setup TypeScript, Tailwind, Router, Query, Supabase client, linting, folder. | Build development stabil; environment terpisah; route dasar tersedia.         |
| 2\. Database & security | Migrations, tabel, index, Auth admin, RLS, Storage policy.                   | Anon/admin test lulus; tidak ada data draft bocor.                            |
| 3\. Public storefront   | Beranda, katalog, pencarian/filter, kategori, detail, WhatsApp.              | Pengunjung dapat menemukan dan menanyakan produk end-to-end.                  |
| 4\. Admin dashboard     | Login, dashboard, CRUD produk, foto, kategori, pengaturan.                   | Admin dapat mengelola katalog tanpa SQL/dashboard database.                   |
| 5\. PWA & polish        | Manifest, service worker, cache, offline fallback, responsive, a11y.         | Installability dan offline behavior telah diuji.                              |
| 6\. QA & release        | E2E, RLS, performance, privacy, production deployment.                       | Semua MUST terpenuhi; tidak ada blocker; rollback/backup plan tersedia.       |
| 7\. Post-launch         | Pantau klik WhatsApp, error, feedback, dan konten.                           | Backlog prioritas berdasarkan penggunaan nyata.                               |

## 22.1 Release Gate

- Tidak ada produk dummy atau kredensial test pada production.

- Nomor WhatsApp dan tautan sosial telah diverifikasi bersama pemilik toko.

- RLS dan Storage policy telah diuji pada environment production atau environment identik.

- URL detail dan kategori lolos pengujian direct navigation dan refresh.

- PWA manifest, icon, service worker, dan offline fallback lolos smoke test.

- Kebijakan privasi, informasi kontak, dan deskripsi cara pembelian tersedia.

- Pemilik toko telah mencoba login, tambah produk, upload foto, dan mengubah status.

# 23. Risiko dan Mitigasi

| **Risiko**                               | **Dampak**                                                                 | **Mitigasi**                                                                                          |
|------------------------------------------|----------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------|
| RLS salah konfigurasi                    | Draft/metadata admin dapat terbaca atau data diubah pihak tidak berwenang. | Uji RLS dengan anon/non-admin/admin; review policy setiap migration; jangan mengandalkan route guard. |
| Secret key terekspos                     | Akses database/storage dapat disalahgunakan.                               | Gunakan publishable key di browser; secret hanya di secret manager/server; rotasi jika terpapar.      |
| Status barang terlambat diperbarui       | Pembeli menghubungi penjual untuk barang yang sudah sold.                  | Aksi cepat status, label yang jelas, dan rutinitas update setelah kesepakatan.                        |
| Foto besar memperlambat katalog          | LCP dan pengalaman mobile menurun.                                         | Resize/compress, gunakan format modern, lazy loading, thumbnail dan ukuran responsif.                 |
| Service worker menyimpan data lama       | Harga/status lama tampil.                                                  | Strategi cache berbeda per resource, indikator data stale, dan pengujian update.                      |
| Kegagalan upload menghasilkan file yatim | Storage membengkak dan data tidak konsisten.                               | Proses upload/hapus bertahap, metadata cleanup, dan job/prosedur pembersihan.                         |
| Trafik SEO rendah karena SPA             | Produk sulit terindeks/preview share kurang optimal.                       | Metadata dinamis dasar, sitemap; evaluasi prerender/SSR jika search acquisition menjadi kanal utama.  |
| Transaksi WhatsApp tidak tercatat        | Tidak ada laporan penjualan otomatis.                                      | Terima sebagai batas MVP; admin memperbarui status manual; tambahkan orders bila diperlukan.          |
| Ketergantungan paket layanan             | Kuota/biaya dapat berubah sesuai pemakaian.                                | Pantau usage dan periksa batas/biaya paket sebelum skala trafik meningkat.                            |

# 24. Keputusan Terbuka

Daftar berikut perlu dijawab pemilik sebelum desain final dan implementasi. Nilai default disediakan agar proyek dapat bergerak tanpa menunggu keputusan yang tidak kritis.

| **ID** | **Pertanyaan**                             | **Default yang Disarankan**                                                        | **Dampak**                    |
|--------|--------------------------------------------|------------------------------------------------------------------------------------|-------------------------------|
| OD-01  | Apa nama toko dan domain?                  | Gunakan nama sementara pada UI; domain ditetapkan sebelum production.              | Branding, metadata, manifest. |
| OD-02  | Kategori awal apa saja?                    | Pemilik menyediakan daftar kategori; mulai dari 4–8 kategori.                      | Navigasi dan filter.          |
| OD-03  | Nomor WhatsApp bisnis?                     | Satu nomor dengan format 62…                                                       | CTA pembelian.                |
| OD-04  | Produk sold tetap terlihat?                | Ya, tetap terlihat dengan badge Sold; dapat difilter/diurutkan.                    | Pengalaman katalog dan SEO.   |
| OD-05  | Apakah kategori wajib?                     | Ya pada MVP agar katalog terstruktur.                                              | Validasi form dan skema.      |
| OD-06  | Berapa foto maksimum per produk?           | 5–8 foto sebagai batas awal; dapat ditetapkan setelah uji storage.                 | UX upload dan biaya storage.  |
| OD-07  | Batas ukuran satu foto?                    | Maksimum awal 5 MB sebelum/ketika upload; optimasi di client bila memungkinkan.    | Kinerja dan kuota.            |
| OD-08  | Apakah perlu wishlist?                     | Tidak pada MVP; evaluasi setelah ada feedback.                                     | Scope dan storage browser.    |
| OD-09  | Apakah akan ada banyak admin?              | Satu admin utama; skema dapat mendukung beberapa admin tepercaya.                  | Provisioning dan role.        |
| OD-10  | Zona waktu toko?                           | Asia/Jakarta untuk tampilan tanggal jika tidak ada keputusan lain.                 | Tanggal publik/admin.         |
| OD-11  | Apakah deskripsi/kebijakan retur tersedia? | Sediakan panduan pembelian dan kebijakan kondisi/retur sebelum rilis.              | Kepercayaan pembeli.          |
| OD-12  | Apakah analytics diaktifkan?               | Mulai tanpa third-party analytics; ukur event klik secara minimal jika diperlukan. | Privasi dan metrik.           |

# 25. Glosarium dan Referensi

## 25.1 Glosarium

| **Istilah**        | **Definisi**                                                                                                         |
|--------------------|----------------------------------------------------------------------------------------------------------------------|
| PWA                | Progressive Web App; aplikasi web dengan kemampuan instalasi dan pengalaman aplikasi melalui browser yang mendukung. |
| SPA                | Single Page Application; navigasi halaman terutama dikelola di sisi client.                                          |
| BaaS               | Backend as a Service; layanan backend terkelola seperti Supabase.                                                    |
| RLS                | Row Level Security; kebijakan database untuk membatasi baris yang dapat dibaca/diubah role tertentu.                 |
| Publishable key    | Kunci client yang dapat digunakan pada frontend dan harus dipasangkan dengan kebijakan akses yang benar.             |
| Secret/service key | Kredensial berprivilege tinggi untuk lingkungan tepercaya; tidak boleh disertakan pada browser.                      |
| Service worker     | Script browser yang dapat mengelola cache dan pengalaman offline untuk PWA.                                          |
| TanStack Query     | Library pengelolaan server state, cache, dan sinkronisasi data di aplikasi React.                                    |
| Reserved           | Barang sedang ditahan/dipesan sementara sesuai kesepakatan penjual dan pembeli.                                      |
| Sold               | Barang telah terjual dan tidak lagi tersedia untuk pembelian.                                                        |
| MVP                | Minimum Viable Product; versi awal dengan fitur minimum untuk penggunaan nyata.                                      |

## 25.2 Referensi Teknis Resmi

Referensi berikut digunakan sebagai acuan implementasi. Periksa kembali dokumentasi ketika mulai membangun karena API, batas paket, dan konfigurasi layanan dapat berubah.

**Supabase – React Auth Quickstart —** https://supabase.com/docs/guides/auth/quickstarts/react
Panduan integrasi Supabase Auth dengan React/Vite.

**Supabase – React Quickstart —** https://supabase.com/docs/guides/getting-started/quickstarts/reactjs
Inisialisasi Supabase dan praktik awal RLS.

**Supabase – Auth Architecture —** https://supabase.com/docs/guides/auth/architecture
Arsitektur Supabase Auth dan JWT.

**Supabase – JavaScript Auth Reference —** https://supabase.com/docs/reference/javascript/auth
Perilaku sesi client dan API Auth.

**Supabase – Row Level Security —** https://supabase.com/docs/guides/database/postgres/row-level-security
Penerapan kebijakan RLS di PostgreSQL.

**Supabase – Storage Access Control —** https://supabase.com/docs/guides/storage/security/access-control
Kontrol akses file pada Supabase Storage.

**Supabase – Edge Functions Auth —** https://supabase.com/docs/guides/functions/auth
Pola autentikasi function server-side bila dibutuhkan.

**Vite PWA – Documentation —** https://vite-pwa-org.netlify.app/
Konfigurasi plugin PWA untuk Vite.

**Vercel – Vite Deployment —** https://vercel.com/docs/frameworks/frontend/vite
Deployment Vite dan konfigurasi SPA deep-link.

**Vercel – Rewrites —** https://vercel.com/docs/routing/rewrites
Konfigurasi rewrite di Vercel.

**W3C – WCAG 2.2 —** https://www.w3.org/TR/WCAG22/
Pedoman aksesibilitas web.

# Lampiran A. Ringkasan Keputusan Produk

| **Keputusan**   | **Baseline yang Disepakati dalam PRD**                                      |
|-----------------|-----------------------------------------------------------------------------|
| Nama arsitektur | React + Vite + TypeScript + Supabase.                                       |
| Server Express  | Tidak digunakan pada MVP.                                                   |
| Auth            | Supabase Auth untuk admin; tidak ada sign-up publik.                        |
| Data            | Supabase PostgreSQL + RLS.                                                  |
| Foto            | Supabase Storage bucket product-images.                                     |
| Realtime        | Opsional; tidak wajib untuk MVP.                                            |
| Pembelian       | WhatsApp deep link; tidak ada checkout/pembayaran online.                   |
| Admin           | Dashboard responsif untuk CRUD produk, foto, kategori, dan pengaturan.      |
| PWA             | Installable, app shell cache, offline fallback; mutasi admin selalu online. |
| Hosting         | Vercel untuk frontend dan Supabase Cloud untuk backend.                     |
| Testing         | Vitest, Testing Library, Playwright, Supabase CLI/pgTAP.                    |

# Lampiran B. Kriteria Kesiapan Sebelum Coding

- Brand/nama toko sementara telah dipilih.

- Kategori awal dan definisi kondisi barang telah disepakati.

- Nomor WhatsApp telah diuji dan menggunakan kode negara yang benar.

- Keputusan apakah produk Sold tetap ditampilkan telah disetujui.

- Admin awal telah ditetapkan dan proses provisioning aman dipahami.

- Skema data dan policy RLS telah direview sebelum frontend admin dibuka.

- Aset logo, icon PWA, dan foto awal disediakan atau ada placeholder yang disetujui.

- Domain dan pemisahan environment development/production telah direncanakan.

> **Penutup**
>
> PRD ini menjadi baseline kebutuhan versi 1.0. Setiap perubahan ruang lingkup, khususnya checkout, payment gateway, pencatatan order, multi-admin, dan kebijakan stok, perlu ditinjau dampaknya terhadap database, keamanan, UI, dan pengujian sebelum diimplementasikan.
