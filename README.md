# VeztNet (PropShare) - Platform Tokenisasi Investasi Kost/Kontrakan

**VeztNet** adalah platform inovatif berbasis web yang memanfaatkan teknologi **Real World Asset (RWA) Tokenization** dan **Blockchain** untuk mendemokratisasi kepemilikan aset properti di lingkungan civitas akademika. Proyek ini diajukan sebagai bagian dari tugas akademik di **Institut Teknologi Bacharuddin Jusuf Habibie (ITH)** pada tahun **2026**.

---

## 📌 Latar Belakang & Masalah Yang Diselesaikan

Investasi properti fisik konvensional umumnya terhambat oleh tingginya modal awal yang dibutuhkan. **VeztNet** hadir untuk mendemokratisasi kepemilikan aset fisik (seperti kost atau kontrakan) dengan memecahnya menjadi unit-unit token digital yang terjangkau secara fraksional. 

Platform ini menyelesaikan beberapa masalah krusial di antaranya:
* **Demokratisasi Investasi:** Menghilangkan batasan modal besar sehingga siapa pun bisa memiliki aset properti produktif secara patungan digital.
* **Transparansi Bagi Hasil:** Menyelesaikan isu ketidakjujuran pengelola dalam pembagian hasil sewa melalui otomasi Smart Contract yang mencatat setiap transaksi secara permanen dan transparan di jaringan blockchain.
* **Likuiditas Tinggi:** Mempermudah investor untuk menjual kembali token kepemilikan aset mereka secara fleksibel tanpa harus menunggu aset fisik terjual.
* **Keamanan Dokumen:** Mengurangi risiko penipuan properti fiktif dengan menyimpan dokumen legalitas yang terverifikasi di jaringan IPFS (InterPlanetary File System).

---

## 👥 Target Pengguna

Sistem ini didesain secara spesifik untuk mengakomodasi empat peran utama di dalam ekosistemnya:
1. **Investor Mikro (Mahasiswa/Dosen):** Individu yang ingin mengalokasikan dana tabungannya ke aset produktif dengan risiko terukur.
2. **Property Owner (Warga/Pemilik Kost):** Pemilik lahan atau bangunan yang membutuhkan modal untuk renovasi atau pengembangan tanpa bunga bank.
3. **Tenant (Penyewa):** Mahasiswa yang membutuhkan tempat tinggal dan melakukan transaksi pembayaran sewa bulanan melalui platform.
4. **Administrator:** Pengelola platform yang bertanggung jawab memvalidasi dokumen legalitas properti dan memoderasi pasar.

---

## 🚀 Fitur Utama Sistem

Platform ini memiliki lima pilar fitur utama:
1. **Marketplace RWA:** Katalog properti kost yang tersedia untuk didanai, lengkap dengan data ROI (Return on Investment), lokasi, dan dokumen legalitas di IPFS.
2. **Dashboard Investasi:** Visualisasi portofolio investor yang menampilkan jumlah token yang dimiliki, estimasi bagi hasil, dan riwayat dividen.
3. **Smart Contract Distribution:** Sistem pembagian hasil sewa otomatis secara proporsional ke wallet investor saat penyewa membayar sewa.
4. **Rental Management:** Fitur bagi penyewa untuk melakukan pemesanan kamar dan pembayaran bulanan terintegrasi.
5. **Verification Engine:** Halaman khusus administrator untuk melakukan *Vetting* (verifikasi) dokumen sertifikat properti sebelum masuk ke pasar.

---

## 🛠️ Arsitektur Teknologi & Implementasi

Proyek ini menggunakan struktur monorepo dengan integrasi teknologi modern:

* **Frontend (Client):** * React.js dengan arsitektur berbasis komponen (`Component.jsx`, `State`, `Props`).
  * Manajemen State menggunakan `useContext` atau `Redux` untuk sinkronisasi login, saldo wallet MetaMask, dan profil pengguna.
  * React Router untuk navigasi Multi-page dan Protected Routes (membatasi akses Dashboard Owner/Admin).
* **Backend (API Server):**
  * Express.js dengan integrasi API menggunakan Axios/Fetch.
  * Database Relasional menggunakan **PostgreSQL** yang dihubungkan lewat **Sequelize ORM** *(Migrasi dari database Prisma sebelumnya)*.
  * Autentikasi Pengguna menggunakan JSON Web Token (JWT).
* **Web3 & Blockchain:**
  * Smart Contract berbasis Solidity menggunakan Hardhat framework.
  * Integrasi Web3 Wallet (MetaMask) untuk autentikasi wallet dan transaksi token.
  * IPFS untuk penyimpanan dokumen legalitas properti secara terdesentralisasi.

---

## 📁 Struktur Folder Proyek

```text
propshare-web/
├── backend/               # Express.js backend API (Sequelize ORM & PostgreSQL)
├── backup/                # Cadangan file konfigurasi lama (termasuk folder Prisma lama)
├── frontend/              # Client-side React app 
├── propshare-contracts/   # Hardhat smart contracts (Solidity)
├── propshare-test/        # Automated testing suite (Mocha/Chai & Docker-compose)
├── .gitignore             # Aturan ignore repositori root
├── package.json           # Root dependency manager
└── README.md              # Dokumentasi proyek

🧑‍💻 Tim Pengembang
Proyek ini disusun dan dikembangkan oleh tim mahasiswa Program Studi Ilmu Komputer, Jurusan Teknologi Produksi Industri, Institut Teknologi Bacharuddin Jusuf Habibie (ITH):

Nama,NIM,Peran
Muhammad Rifki Rusli,231011027,"Fullstack Developer, Blockchain & Smart Contract"
Putri Adelia,231011024,UI/UX Designer & Frontend Developer
Ryan Hidayat,231011074,QA Engineer & Backend Support
