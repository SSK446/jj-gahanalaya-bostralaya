#!/usr/bin/env node
/*
 * Generate an scrypt hash for ADMIN_PASSWORD_HASH.
 *
 * Usage (PowerShell):
 *   $env:ADMIN_PASSWORD = "your-admin-password"
 *   node scripts/hash-admin-password.cjs
 *
 * Then copy the printed value into Render as ADMIN_PASSWORD_HASH.
 * Do not commit the real password or the generated hash if it protects a live account.
 */
const crypto = require('node:crypto');

const password = process.env.ADMIN_PASSWORD || '';
if (!password) {
  console.error('Set ADMIN_PASSWORD in your environment before running this script.');
  process.exit(1);
}

const N = 16384;
const r = 8;
const p = 1;
const keyLength = 64;
const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(password, salt, keyLength, {
  N,
  r,
  p,
  maxmem: 96 * 1024 * 1024
});

process.stdout.write(`scrypt$${N}$${r}$${p}$${salt.toString('base64url')}$${hash.toString('base64url')}\n`);
