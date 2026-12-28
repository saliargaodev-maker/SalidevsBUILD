import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const DEVELOPER_USERNAME = 'saliargaodev';
export const INTERNAL_AUTH_DOMAIN = 'sabai-users.local';

export function normalizeUsername(raw?: string | null): string {
  if (!raw) return '';
  return raw.trim().toLowerCase().replace(/^@/, '');
}

export function isValidUsername(raw?: string | null): boolean {
  return /^[a-z0-9_.]{3,30}$/.test(normalizeUsername(raw));
}

export function usernameToAuthEmail(username: string): string {
  return `${normalizeUsername(username)}@${INTERNAL_AUTH_DOMAIN}`;
}

export function extractUsernameFromEmail(email?: string | null): string {
  if (!email) return '';
  const lower = email.trim().toLowerCase();
  const suffix = `@${INTERNAL_AUTH_DOMAIN}`;
  return lower.endsWith(suffix) ? lower.slice(0, -suffix.length) : '';
}

export function isDeveloperUsername(username?: string | null): boolean {
  return normalizeUsername(username) === DEVELOPER_USERNAME;
}

export function isDeveloperEmail(email?: string | null): boolean {
  return isDeveloperUsername(extractUsernameFromEmail(email));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
