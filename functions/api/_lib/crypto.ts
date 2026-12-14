/**
 * Web Crypto API (crypto.subtle) cryptographic primitives for Cloudflare Workers & Pages Functions.
 * Zero Node.js dependencies.
 */

export const PBKDF2_ITERATIONS = 100_000;
export const PBKDF2_HASH = 'SHA-256';
export const SALT_BYTE_LENGTH = 16;
export const DERIVED_KEY_BITS = 256;

const textEncoder = new TextEncoder();

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) {
    throw new Error('Invalid hex string');
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function generateSaltHex(byteLength = SALT_BYTE_LENGTH): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

export function generateRandomToken(byteLength = 32): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return bytesToBase64Url(buf);
}

export function generateId(prefix: string): string {
  const buf = new Uint8Array(9);
  crypto.getRandomValues(buf);
  return `${prefix}_${bytesToHex(buf)}`;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(input));
  return bytesToHex(new Uint8Array(digest));
}

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const aBytes = textEncoder.encode(a);
  const bBytes = textEncoder.encode(b);
  if (aBytes.length !== bBytes.length) {
    // Still perform constant-time work against self to minimize timing delta
    let dummy = 0;
    for (let i = 0; i < aBytes.length; i++) {
      dummy |= aBytes[i] ^ aBytes[i];
    }
    return dummy !== 0 && false;
  }
  return timingSafeEqualBytes(aBytes, bBytes);
}

/**
 * Derives a PBKDF2-HMAC-SHA256 hash (100,000 iterations) with a per-record random salt.
 */
export async function hashSecret(
  secret: string,
  saltHex?: string,
  iterations = PBKDF2_ITERATIONS
): Promise<{ hash: string; salt: string }> {
  const salt = saltHex ?? generateSaltHex();
  const saltBytes = hexToBytes(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: PBKDF2_HASH,
    },
    keyMaterial,
    DERIVED_KEY_BITS
  );

  return {
    hash: bytesToHex(new Uint8Array(derivedBits)),
    salt,
  };
}

/**
 * Constant-time verification of a plaintext secret against a stored PBKDF2 hash + salt.
 */
export async function verifySecret(
  secret: string,
  expectedHashHex: string,
  saltHex: string,
  iterations = PBKDF2_ITERATIONS
): Promise<boolean> {
  if (!secret || !expectedHashHex || !saltHex) return false;
  try {
    const { hash } = await hashSecret(secret, saltHex, iterations);
    return timingSafeEqualBytes(hexToBytes(hash), hexToBytes(expectedHashHex));
  } catch {
    return false;
  }
}
