/**
 * Zero-knowledge sync layer.
 *
 * The vault is serialised, encrypted client-side with AES-256-GCM (key derived
 * from master password via PBKDF2), then pushed to Convex as a base64 blob.
 * Convex never sees plaintext. Pull decrypts locally before any data reaches
 * the UI.
 *
 * Version scheme: optimistic concurrency — the client sends the version it last
 * knew. If the server has a newer version a conflict is returned; the UI then
 * prompts the user to choose local vs. server.
 */

import { ConvexReactClient } from 'convex/react';
import { anyApi } from 'convex/server';

// Use anyApi to reference functions by string path — avoids generated file dependency
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const api: any = anyApi;

// ─── Crypto helpers ───────────────────────────────────────────────────────────

const PBKDF2_ITERATIONS = 210_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

async function deriveKey(password: string, saltHex: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const salt = hexToBytes(saltHex);
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptBlob(plaintext: string, password: string): Promise<{ ciphertext: string; nonce: string; salt: string }> {
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(SALT_BYTES)));
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveKey(password, salt);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext),
  );
  return {
    ciphertext: bufToBase64(encrypted),
    nonce: bytesToHex(iv),
    salt,
  };
}

export async function decryptBlob(ciphertext: string, nonce: string, salt: string, password: string): Promise<string> {
  const key = await deriveKey(password, salt);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: hexToBytes(nonce) },
    key,
    base64ToBuf(ciphertext),
  );
  return new TextDecoder().decode(decrypted);
}

// ─── Sync operations ─────────────────────────────────────────────────────────

export type SyncResult =
  | { ok: true; serverVersion: number }
  | { ok: false; conflict: true; serverVersion: number }
  | { ok: false; conflict: false; error: string };

/**
 * Push the local vault (JSON string) to Convex.
 * The JSON is encrypted before upload — Convex only stores ciphertext.
 *
 * @param vaultJson  Decrypted vault JSON (from Tauri export)
 * @param password   Master password used as encryption key seed
 * @param knownVersion The version this client last pulled (0 = first push)
 */
export async function pushVault(
  convex: ConvexReactClient,
  vaultJson: string,
  password: string,
  knownVersion: number,
): Promise<SyncResult> {
  try {
    const { ciphertext, nonce, salt } = await encryptBlob(vaultJson, password);
    // Store salt alongside nonce so we can re-derive the key on pull
    const fullNonce = `${salt}:${nonce}`;

    const result = await convex.mutation(api.vault.pushVault, {
      encryptedBlob: ciphertext,
      nonce: fullNonce,
      expectedVersion: knownVersion,
    });

    if (result.conflict) {
      return { ok: false, conflict: true, serverVersion: result.serverVersion };
    }
    return { ok: true, serverVersion: result.serverVersion };
  } catch (err) {
    return { ok: false, conflict: false, error: String(err) };
  }
}

/**
 * Pull the latest encrypted vault from Convex and decrypt it.
 * Returns null if no vault exists on the server yet.
 */
export async function pullVault(
  convex: ConvexReactClient,
  password: string,
): Promise<{ vaultJson: string; serverVersion: number } | null> {
  const record = await convex.query(api.vault.getVault, {});
  if (!record) return null;

  const [salt, nonce] = record.nonce.split(':');
  const vaultJson = await decryptBlob(record.encryptedBlob, nonce, salt, password);
  return { vaultJson, serverVersion: record.blobVersion };
}

// ─── Byte helpers ─────────────────────────────────────────────────────────────

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

function bufToBase64(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

function base64ToBuf(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer;
}
