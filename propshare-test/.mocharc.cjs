// .mocharc.cjs
// Konfigurasi Mocha untuk PropShare Unit Tests
module.exports = {
  // Pola file test yang dijalankan
  spec: "test/**/*.test.js",

  // Timeout per test case (ms)
  timeout: 5000,

  // Format laporan saat npm test
  reporter: "spec",

  // Warna pada output terminal
  color: true,

  // Recursive scan folder test
  recursive: true,

  // Exit otomatis setelah semua test selesai
  exit: true,
};
