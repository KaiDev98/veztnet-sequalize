/**
 * authUtils.js
 * Module 1 - Autentikasi & Validasi
 * Penanggung Jawab: Muhammad Rifki Rusli (231011027)
 */

/**
 * Validasi format email
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  if (!email || typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * Validasi kekuatan password
 * Password harus min 8 karakter, ada huruf besar, kecil, dan angka
 * @param {string} password
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validatePassword(password) {
  const errors = [];
  if (!password || typeof password !== "string") {
    return { valid: false, errors: ["Password tidak boleh kosong"] };
  }
  if (password.length < 8) errors.push("Password minimal 8 karakter");
  if (!/[A-Z]/.test(password)) errors.push("Password harus mengandung huruf besar");
  if (!/[a-z]/.test(password)) errors.push("Password harus mengandung huruf kecil");
  if (!/[0-9]/.test(password)) errors.push("Password harus mengandung angka");
  return { valid: errors.length === 0, errors };
}

/**
 * Validasi data form registrasi
 * @param {{ fullName: string, email: string, password: string, confirmPassword: string, role: string }} formData
 * @returns {{ isValid: boolean, errors: Object }}
 */
function validateRegisterForm(formData) {
  const errors = {};

  if (!formData.fullName || formData.fullName.trim().length < 3) {
    errors.fullName = "Nama lengkap minimal 3 karakter";
  }

  if (!isValidEmail(formData.email)) {
    errors.email = "Format email tidak valid";
  }

  const passResult = validatePassword(formData.password);
  if (!passResult.valid) {
    errors.password = passResult.errors[0];
  }

  if (formData.password !== formData.confirmPassword) {
    errors.confirmPassword = "Konfirmasi password tidak cocok";
  }

  const validRoles = ["investor", "owner", "tenant"];
  if (!validRoles.includes(formData.role)) {
    errors.role = "Role tidak valid";
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Decode payload dari JWT token (tanpa verifikasi signature)
 * @param {string} token
 * @returns {Object|null}
 */
function decodeJwtPayload(token) {
  try {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = Buffer.from(parts[1], "base64").toString("utf-8");
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

/**
 * Cek apakah JWT token sudah expired
 * @param {string} token
 * @returns {boolean}
 */
function isTokenExpired(token) {
  const payload = decodeJwtPayload(token);
  if (!payload || !payload.exp) return true;
  return Date.now() >= payload.exp * 1000;
}

/**
 * Sanitasi input untuk mencegah XSS sederhana
 * @param {string} input
 * @returns {string}
 */
function sanitizeInput(input) {
  if (typeof input !== "string") return "";
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

module.exports = {
  isValidEmail,
  validatePassword,
  validateRegisterForm,
  decodeJwtPayload,
  isTokenExpired,
  sanitizeInput,
};