/**
 * ============================================================
 *  MODULE 1 — AUTENTIKASI & VALIDASI
 *  Penanggung Jawab : Muhammad Rifki Rusli (231011027)
 *  File             : test/module1-auth/auth.test.js
 *  Runner           : Mocha + Chai
 * ============================================================
 */

"use strict";

const { expect } = require("chai");
const {
  isValidEmail,
  validatePassword,
  validateRegisterForm,
  decodeJwtPayload,
  isTokenExpired,
  sanitizeInput,
} = require("../../src/utils/authUtils");

// ─────────────────────────────────────────────
//  SUITE 1 : isValidEmail
// ─────────────────────────────────────────────
describe("[Module 1 - Rifki] isValidEmail()", () => {
  it("TC-AUTH-01 ✅ harus mengembalikan true untuk email valid", () => {
    expect(isValidEmail("rifki@example.com")).to.be.true;
    expect(isValidEmail("mahasiswa.123@itbi.ac.id")).to.be.true;
  });

  it("TC-AUTH-02 ❌ harus mengembalikan false untuk email tanpa '@'", () => {
    expect(isValidEmail("rifkiexample.com")).to.be.false;
  });

  it("TC-AUTH-03 ❌ harus mengembalikan false untuk email tanpa domain", () => {
    expect(isValidEmail("rifki@")).to.be.false;
  });

  it("TC-AUTH-04 ❌ harus mengembalikan false untuk input null/undefined", () => {
    expect(isValidEmail(null)).to.be.false;
    expect(isValidEmail(undefined)).to.be.false;
    expect(isValidEmail("")).to.be.false;
  });
});

// ─────────────────────────────────────────────
//  SUITE 2 : validatePassword
// ─────────────────────────────────────────────
describe("[Module 1 - Rifki] validatePassword()", () => {
  it("TC-AUTH-05 ✅ harus valid untuk password yang memenuhi semua kriteria", () => {
    const result = validatePassword("Rifki123");
    expect(result.valid).to.be.true;
    expect(result.errors).to.have.lengthOf(0);
  });

  it("TC-AUTH-06 ❌ harus invalid jika password kurang dari 8 karakter", () => {
    const result = validatePassword("Ab1");
    expect(result.valid).to.be.false;
    expect(result.errors).to.include("Password minimal 8 karakter");
  });

  it("TC-AUTH-07 ❌ harus invalid jika tidak ada huruf besar", () => {
    const result = validatePassword("rifki123");
    expect(result.valid).to.be.false;
    expect(result.errors).to.include("Password harus mengandung huruf besar");
  });

  it("TC-AUTH-08 ❌ harus invalid jika tidak ada angka", () => {
    const result = validatePassword("RifkiPassword");
    expect(result.valid).to.be.false;
    expect(result.errors).to.include("Password harus mengandung angka");
  });
});

// ─────────────────────────────────────────────
//  SUITE 3 : validateRegisterForm
// ─────────────────────────────────────────────
describe("[Module 1 - Rifki] validateRegisterForm()", () => {
  const validForm = {
    fullName: "Muhammad Rifki Rusli",
    email: "rifki@itbi.ac.id",
    password: "Rifki2026",
    confirmPassword: "Rifki2026",
    role: "investor",
  };

  it("TC-AUTH-09 ✅ harus valid untuk data registrasi yang lengkap dan benar", () => {
    const result = validateRegisterForm(validForm);
    expect(result.isValid).to.be.true;
    expect(result.errors).to.deep.equal({});
  });

  it("TC-AUTH-10 ❌ harus invalid jika password dan konfirmasi tidak cocok", () => {
    const form = { ...validForm, confirmPassword: "BedaPassword99" };
    const result = validateRegisterForm(form);
    expect(result.isValid).to.be.false;
    expect(result.errors).to.have.property("confirmPassword");
  });

  it("TC-AUTH-11 ❌ harus invalid jika role bukan investor/owner/tenant", () => {
    const form = { ...validForm, role: "superadmin" };
    const result = validateRegisterForm(form);
    expect(result.isValid).to.be.false;
    expect(result.errors).to.have.property("role");
  });

  it("TC-AUTH-12 ❌ harus invalid jika nama kurang dari 3 karakter", () => {
    const form = { ...validForm, fullName: "Ri" };
    const result = validateRegisterForm(form);
    expect(result.isValid).to.be.false;
    expect(result.errors).to.have.property("fullName");
  });
});

// ─────────────────────────────────────────────
//  SUITE 4 : decodeJwtPayload
// ─────────────────────────────────────────────
describe("[Module 1 - Rifki] decodeJwtPayload()", () => {
  // Token dummy: header.payload.signature
  // Payload: { "sub": "231011027", "role": "investor", "exp": 9999999999 }
  const validToken =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
    Buffer.from(JSON.stringify({ sub: "231011027", role: "investor", exp: 9999999999 })).toString("base64") +
    ".dummy_signature";

  it("TC-AUTH-13 ✅ harus mengembalikan payload yang benar dari token valid", () => {
    const payload = decodeJwtPayload(validToken);
    expect(payload).to.be.an("object");
    expect(payload.sub).to.equal("231011027");
    expect(payload.role).to.equal("investor");
  });

  it("TC-AUTH-14 ❌ harus mengembalikan null jika token bukan format JWT", () => {
    expect(decodeJwtPayload("bukan.jwt")).to.be.null;
    expect(decodeJwtPayload("")).to.be.null;
    expect(decodeJwtPayload(null)).to.be.null;
  });
});

// ─────────────────────────────────────────────
//  SUITE 5 : isTokenExpired
// ─────────────────────────────────────────────
describe("[Module 1 - Rifki] isTokenExpired()", () => {
  it("TC-AUTH-15 ✅ harus mengembalikan false untuk token yang belum expired", () => {
    const futureToken =
      "eyJhbGciOiJIUzI1NiJ9." +
      Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64") +
      ".sig";
    expect(isTokenExpired(futureToken)).to.be.false;
  });

  it("TC-AUTH-16 ❌ harus mengembalikan true untuk token yang sudah expired", () => {
    const pastToken =
      "eyJhbGciOiJIUzI1NiJ9." +
      Buffer.from(JSON.stringify({ exp: 1 })).toString("base64") +
      ".sig";
    expect(isTokenExpired(pastToken)).to.be.true;
  });
});

// ─────────────────────────────────────────────
//  SUITE 6 : sanitizeInput
// ─────────────────────────────────────────────
describe("[Module 1 - Rifki] sanitizeInput()", () => {
  it("TC-AUTH-17 ✅ harus encode karakter HTML berbahaya", () => {
    const input = '<script>alert("xss")</script>';
    const result = sanitizeInput(input);
    expect(result).to.not.include("<script>");
    expect(result).to.include("&lt;script&gt;");
  });

  it("TC-AUTH-18 ✅ harus mengembalikan string kosong jika input bukan string", () => {
    expect(sanitizeInput(null)).to.equal("");
    expect(sanitizeInput(123)).to.equal("");
  });
});