/**
 * AES-256-GCM encryption for sensitive secrets (API keys).
 * Never expose plaintext keys to the client.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

import crypto from 'crypto';

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;
const TAG_LEN = 16;

function getKey(): Buffer {
  const hex = process.env.ENCRYPTION_KEY ?? '';
  if (!hex || hex.length < 64) {
    // dev fallback — DO NOT use in production
    return crypto.createHash('sha256').update(hex || 'dev-only-fallback').digest();
  }
  return Buffer.from(hex.slice(0, 64), 'hex');
}

export interface EncryptedSecret {
  encrypted: string;
  iv: string;
  tag: string;
}

export function encryptSecret(plain: string): EncryptedSecret {
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, getKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    encrypted: enc.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
  };
}

export function decryptSecret(parts: { encrypted: string; iv: string; tag: string }): string {
  const iv = Buffer.from(parts.iv, 'base64');
  const tag = Buffer.from(parts.tag, 'base64');
  const enc = Buffer.from(parts.encrypted, 'base64');
  const decipher = crypto.createDecipheriv(ALGO, getKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
}

export function decryptSecretString(payload: string): string {
  const buf = Buffer.from(payload, 'base64');
  const iv = buf.subarray(0, IV_LEN);
  const tag = buf.subarray(IV_LEN, IV_LEN + TAG_LEN);
  const enc = buf.subarray(IV_LEN + TAG_LEN);
  const decipher = crypto.createDecipheriv(ALGO, getKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
}

export function keyHint(plain: string): string {
  if (plain.length <= 8) return '****';
  return `${plain.slice(0, 4)}…${plain.slice(-4)}`;
}
