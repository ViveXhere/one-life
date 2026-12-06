import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseAppletConfig from '../../firebase-applet-config.json';
import {
  CHAPTER_METADATA,
  ChapterId,
  LeaderboardEntry,
  PlayerRecord,
  PlayerStatus,
} from '../game/types';

/**
 * ============================================================================
 * FIREBASE CONFIGURATION (ONE BREATH: NO RESPAWN)
 * ============================================================================
 * Pre-wired with the provisioned AI Studio Firebase configuration from
 * `firebase-applet-config.json`. To swap in a separate Firebase Console project:
 *   1. Replace `firebaseConfig` fields below with your Project Settings keys.
 *   2. Enable Google Sign-In in Firebase Console -> Authentication -> Sign-in method.
 *   3. Add your hosting domain to Authorized Domains.
 *   4. Paste `firestore.rules` into Firestore Database -> Rules.
 */
const firebaseConfig = {
  apiKey: firebaseAppletConfig.apiKey,
  authDomain: firebaseAppletConfig.authDomain,
  projectId: firebaseAppletConfig.projectId,
  storageBucket: firebaseAppletConfig.storageBucket,
  messagingSenderId: firebaseAppletConfig.messagingSenderId,
  appId: firebaseAppletConfig.appId,
  firestoreDatabaseId: firebaseAppletConfig.firestoreDatabaseId,
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_EMAIL = 'vivexhere@gmail.com';

export function isAdminEmail(email: string | null | undefined): boolean {
  return (email ?? '').trim().toLowerCase() === ADMIN_EMAIL;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Startup connectivity check against Firestore server.
 */
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration — Firestore client is offline.');
      return false;
    }
    return true;
  }
}

testConnection();

// Defensive schema sanitization synced verbatim with firebase-blueprint.json
function sanitizeText(input: string | null | undefined, maxLength: number, fallback: string): string {
  const cleaned = (input ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallback.slice(0, maxLength);
  return cleaned.slice(0, maxLength);
}

function clampChapter(ch: number): ChapterId {
  const n = Math.floor(Number.isFinite(ch) ? ch : 1);
  if (n <= 1) return 1;
  if (n >= 50) return 50;
  return n as ChapterId;
}

function clampKills(kills: number): number {
  if (!Number.isFinite(kills) || kills < 0) return 0;
  return Math.min(10000, Math.floor(kills));
}

export function statusPriorityOf(status: PlayerStatus): number {
  if (status === 'ESCAPED') return 3;
  if (status === 'ALIVE') return 2;
  return 1;
}

export function computeRankScore(
  maxChapter: ChapterId,
  status: PlayerStatus,
  kills: number,
): number {
  const priority = statusPriorityOf(status);
  return maxChapter * 10000000 + priority * 1000000 + clampKills(kills);
}

function buildSyncedPayloads(params: {
  uid: string;
  email: string;
  displayName: string;
  status: PlayerStatus;
  maxChapter: ChapterId;
  progressLabel: string;
  kills: number;
  deathReason: string;
}) {
  const uid = sanitizeText(params.uid, 128, 'unknown');
  const email = sanitizeText(params.email, 254, 'unknown@gmail.com');
  const displayName = sanitizeText(params.displayName, 64, 'OPERATIVE');
  const maxChapter = clampChapter(params.maxChapter);
  const progressLabel = sanitizeText(
    params.progressLabel,
    80,
    CHAPTER_METADATA[maxChapter].progressLabel,
  );
  const kills = clampKills(params.kills);
  const deathReason = params.deathReason
    ? sanitizeText(params.deathReason, 160, '')
    : '';
  const statusPriority = statusPriorityOf(params.status);
  const rankScore = computeRankScore(maxChapter, params.status, kills);
  const ts = serverTimestamp();

  const playerDoc = {
    uid,
    email,
    displayName,
    status: params.status,
    maxChapter,
    progressLabel,
    kills,
    deathReason,
    updatedAt: ts,
  };

  const leaderboardDoc = {
    uid,
    displayName,
    status: params.status,
    statusPriority,
    maxChapter,
    progressLabel,
    kills,
    rankScore,
    deathReason,
    updatedAt: ts,
  };

  return { playerDoc, leaderboardDoc };
}

export async function signInWithGoogle(): Promise<User> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      throw new Error(
        `Domain "${host}" is not authorized in Firebase Console (Project: ${firebaseConfig.projectId} -> Authentication -> Settings -> Authorized domains). Add "${host}" to enable Google Sign-In.`,
      );
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('Sign-In popup was blocked by your browser. Please allow popups and try again.');
    }
    throw err;
  }
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

export async function fetchOrCreatePlayerRecord(user: User): Promise<PlayerRecord> {
  const playerPath = `players/${user.uid}`;
  const playerRef = doc(db, 'players', user.uid);
  const leaderboardRef = doc(db, 'leaderboard', user.uid);

  let snap;
  try {
    snap = await getDoc(playerRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, playerPath);
  }

  if (snap.exists()) {
    const data = snap.data();
    return {
      uid: String(data.uid ?? user.uid),
      email: String(data.email ?? user.email ?? ''),
      displayName: String(data.displayName ?? user.displayName ?? 'OPERATIVE'),
      status: (data.status as PlayerStatus) || 'ALIVE',
      maxChapter: clampChapter(Number(data.maxChapter ?? 1)),
      progressLabel: String(data.progressLabel ?? CHAPTER_METADATA[1].progressLabel),
      kills: clampKills(Number(data.kills ?? 0)),
      deathReason: String(data.deathReason ?? ''),
      updatedAt: data.updatedAt,
    };
  }

  const displayName = sanitizeText(
    user.displayName || user.email?.split('@')[0],
    64,
    'OPERATIVE',
  );
  const { playerDoc, leaderboardDoc } = buildSyncedPayloads({
    uid: user.uid,
    email: user.email ?? 'operative@gmail.com',
    displayName,
    status: 'ALIVE',
    maxChapter: 1,
    progressLabel: CHAPTER_METADATA[1].progressLabel,
    kills: 0,
    deathReason: '',
  });

  try {
    const batch = writeBatch(db);
    batch.set(playerRef, playerDoc);
    batch.set(leaderboardRef, leaderboardDoc);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, playerPath);
  }

  return {
    uid: user.uid,
    email: playerDoc.email,
    displayName: playerDoc.displayName,
    status: 'ALIVE',
    maxChapter: 1,
    progressLabel: playerDoc.progressLabel,
    kills: 0,
    deathReason: '',
  };
}

export async function syncAliveProgress(
  user: User,
  currentRecord: PlayerRecord,
  chapter: ChapterId,
  kills: number,
): Promise<PlayerRecord> {
  if (currentRecord.status !== 'ALIVE') return currentRecord;

  const nextChapter = clampChapter(Math.max(currentRecord.maxChapter, chapter));
  const nextKills = clampKills(Math.max(currentRecord.kills, kills));
  const nextLabel = CHAPTER_METADATA[nextChapter].progressLabel;

  // Skip no-op writes
  if (
    nextChapter === currentRecord.maxChapter &&
    nextKills === currentRecord.kills &&
    nextLabel === currentRecord.progressLabel
  ) {
    return currentRecord;
  }

  const playerPath = `players/${user.uid}`;
  const playerRef = doc(db, 'players', user.uid);
  const leaderboardRef = doc(db, 'leaderboard', user.uid);

  const rankScore = computeRankScore(nextChapter, 'ALIVE', nextKills);
  const ts = serverTimestamp();

  try {
    const batch = writeBatch(db);
    batch.update(playerRef, {
      displayName: sanitizeText(currentRecord.displayName, 64, 'OPERATIVE'),
      maxChapter: nextChapter,
      progressLabel: nextLabel,
      kills: nextKills,
      updatedAt: ts,
    });
    batch.update(leaderboardRef, {
      displayName: sanitizeText(currentRecord.displayName, 64, 'OPERATIVE'),
      status: 'ALIVE',
      statusPriority: 2,
      maxChapter: nextChapter,
      progressLabel: nextLabel,
      kills: nextKills,
      rankScore,
      deathReason: '',
      updatedAt: ts,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, playerPath);
  }

  return {
    ...currentRecord,
    maxChapter: nextChapter,
    progressLabel: nextLabel,
    kills: nextKills,
  };
}

export async function lockPlayerDead(
  user: User,
  currentRecord: PlayerRecord,
  chapter: ChapterId,
  kills: number,
  deathReason: string,
): Promise<PlayerRecord> {
  const finalChapter = clampChapter(Math.max(currentRecord.maxChapter, chapter));
  const finalKills = clampKills(Math.max(currentRecord.kills, kills));
  const finalLabel = CHAPTER_METADATA[finalChapter].progressLabel;
  const cleanReason = sanitizeText(
    deathReason,
    160,
    `Eliminated in Chapter ${finalChapter}`,
  );

  const playerPath = `players/${user.uid}`;
  const playerRef = doc(db, 'players', user.uid);
  const leaderboardRef = doc(db, 'leaderboard', user.uid);
  const rankScore = computeRankScore(finalChapter, 'DEAD', finalKills);
  const ts = serverTimestamp();

  try {
    const batch = writeBatch(db);
    batch.update(playerRef, {
      status: 'DEAD',
      maxChapter: finalChapter,
      progressLabel: finalLabel,
      kills: finalKills,
      deathReason: cleanReason,
      updatedAt: ts,
    });
    batch.update(leaderboardRef, {
      displayName: sanitizeText(currentRecord.displayName, 64, 'OPERATIVE'),
      status: 'DEAD',
      statusPriority: 1,
      maxChapter: finalChapter,
      progressLabel: finalLabel,
      kills: finalKills,
      rankScore,
      deathReason: cleanReason,
      updatedAt: ts,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, playerPath);
  }

  return {
    ...currentRecord,
    status: 'DEAD',
    maxChapter: finalChapter,
    progressLabel: finalLabel,
    kills: finalKills,
    deathReason: cleanReason,
  };
}

export async function lockPlayerEscaped(
  user: User,
  currentRecord: PlayerRecord,
  kills: number,
): Promise<PlayerRecord> {
  const finalKills = clampKills(Math.max(currentRecord.kills, kills));
  const finalLabel = 'Ch. 50 - Surface Citadel (ESCAPED)';
  const note = 'Defeated OMEGA Prime & Breached Surface Portal with HELIOS Blackbox';

  const playerPath = `players/${user.uid}`;
  const playerRef = doc(db, 'players', user.uid);
  const leaderboardRef = doc(db, 'leaderboard', user.uid);
  const rankScore = computeRankScore(50, 'ESCAPED', finalKills);
  const ts = serverTimestamp();

  try {
    const batch = writeBatch(db);
    batch.update(playerRef, {
      status: 'ESCAPED',
      maxChapter: 50,
      progressLabel: finalLabel,
      kills: finalKills,
      deathReason: note,
      updatedAt: ts,
    });
    batch.update(leaderboardRef, {
      displayName: sanitizeText(currentRecord.displayName, 64, 'OPERATIVE'),
      status: 'ESCAPED',
      statusPriority: 3,
      maxChapter: 50,
      progressLabel: finalLabel,
      kills: finalKills,
      rankScore,
      deathReason: note,
      updatedAt: ts,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, playerPath);
  }

  return {
    ...currentRecord,
    status: 'ESCAPED',
    maxChapter: 50,
    progressLabel: finalLabel,
    kills: finalKills,
    deathReason: note,
  };
}

export async function adminRevivePlayer(
  user: User,
  currentRecord: PlayerRecord,
): Promise<PlayerRecord> {
  if (!isAdminEmail(user.email)) {
    throw new Error('Unauthorized: Admin override restricted.');
  }

  const playerPath = `players/${user.uid}`;
  const playerRef = doc(db, 'players', user.uid);
  const leaderboardRef = doc(db, 'leaderboard', user.uid);

  const { playerDoc, leaderboardDoc } = buildSyncedPayloads({
    uid: user.uid,
    email: user.email ?? ADMIN_EMAIL,
    displayName: currentRecord.displayName,
    status: 'ALIVE',
    maxChapter: 1,
    progressLabel: CHAPTER_METADATA[1].progressLabel,
    kills: 0,
    deathReason: '',
  });

  try {
    const batch = writeBatch(db);
    batch.set(playerRef, playerDoc);
    batch.set(leaderboardRef, leaderboardDoc);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, playerPath);
  }

  return {
    uid: user.uid,
    email: playerDoc.email,
    displayName: playerDoc.displayName,
    status: 'ALIVE',
    maxChapter: 1,
    progressLabel: playerDoc.progressLabel,
    kills: 0,
    deathReason: '',
  };
}

export async function adminJumpChapter(
  user: User,
  currentRecord: PlayerRecord,
  targetChapter: ChapterId,
  kills: number,
): Promise<PlayerRecord> {
  if (!isAdminEmail(user.email)) {
    throw new Error('Unauthorized: Admin override restricted.');
  }

  const playerPath = `players/${user.uid}`;
  const playerRef = doc(db, 'players', user.uid);
  const leaderboardRef = doc(db, 'leaderboard', user.uid);
  const label = CHAPTER_METADATA[targetChapter].progressLabel;

  const { playerDoc, leaderboardDoc } = buildSyncedPayloads({
    uid: user.uid,
    email: user.email ?? ADMIN_EMAIL,
    displayName: currentRecord.displayName,
    status: 'ALIVE',
    maxChapter: targetChapter,
    progressLabel: label,
    kills,
    deathReason: '',
  });

  try {
    const batch = writeBatch(db);
    batch.set(playerRef, playerDoc);
    batch.set(leaderboardRef, leaderboardDoc);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, playerPath);
  }

  return {
    uid: user.uid,
    email: playerDoc.email,
    displayName: playerDoc.displayName,
    status: 'ALIVE',
    maxChapter: targetChapter,
    progressLabel: label,
    kills: playerDoc.kills,
    deathReason: '',
  };
}

export async function fetchGlobalLeaderboard(): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('rankScore', '>=', 11000000),
      orderBy('rankScore', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    const entries: LeaderboardEntry[] = snap.docs.map((d) => {
      const data = d.data();
      const status = (data.status as PlayerStatus) || 'DEAD';
      const maxChapter = clampChapter(Number(data.maxChapter ?? 1));
      const kills = clampKills(Number(data.kills ?? 0));
      return {
        uid: String(data.uid ?? d.id),
        displayName: String(data.displayName ?? 'OPERATIVE'),
        status,
        statusPriority: Number(data.statusPriority ?? statusPriorityOf(status)),
        maxChapter,
        progressLabel: String(data.progressLabel ?? CHAPTER_METADATA[maxChapter].progressLabel),
        kills,
        rankScore: Number(data.rankScore ?? computeRankScore(maxChapter, status, kills)),
        deathReason: String(data.deathReason ?? ''),
        updatedAt: data.updatedAt,
      };
    });

    // Deterministic tie-broken sort: maxChapter desc -> ESCAPED > ALIVE > DEAD -> kills desc
    entries.sort((a, b) => {
      if (b.maxChapter !== a.maxChapter) return b.maxChapter - a.maxChapter;
      const pDiff = statusPriorityOf(b.status) - statusPriorityOf(a.status);
      if (pDiff !== 0) return pDiff;
      return b.kills - a.kills;
    });

    return entries.slice(0, 50);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
