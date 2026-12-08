// Cartea online: link de descărcare unic, valabil un număr de zile și de descărcări, doar după plată.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Calea absolută a PDF-ului (EBOOK_FILE poate fi absolută sau relativă la rădăcina proiectului). */
export const ebookPath = () => path.resolve(projectRoot, config.ebookFile);
export const ebookAvailable = () => fs.existsSync(ebookPath());

export const newDownloadToken = () => crypto.randomBytes(32).toString('base64url'); // 43 de caractere

export const downloadUrl = (baseUrl, token) => `${baseUrl}/api/download/${token}`;
