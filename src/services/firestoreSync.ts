import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface FirestoreGameScore {
  id: string;
  uid: string;
  playerName: string;
  score: number;
  wave: number;
  accuracy: number;
}

export interface FirestoreAiSession {
  id: string;
  uid: string;
  title: string;
  model: string;
  useSearch: boolean;
  summary: string;
  messageCount: number;
}

export interface FirestoreAudioPreset {
  id: string;
  uid: string;
  name: string;
  bpm: number;
  scale: string;
  mood: string;
  pattern: number[];
}

export interface FirestoreJsonExportRecord {
  id: string;
  uid: string;
  fileName: string;
  sourceFormat: string;
  recordCount: number;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function ensureFirestoreUserProfile(): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const publicPath = `users/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        displayName: (user.displayName || user.email?.split('@')[0] || 'NEEVEX User').slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: false }
    );
  } catch (err) {
    // Document may already exist with immutable createdAt; ignore only on merge conflict or handle cleanly
    if (err instanceof Error && !err.message.includes('PERMISSION_DENIED')) {
      handleFirestoreError(err, OperationType.WRITE, publicPath);
    }
  }

  if (user.email) {
    const privatePath = `users/${user.uid}/private/profile`;
    try {
      await setDoc(
        doc(db, 'users', user.uid, 'private', 'profile'),
        {
          uid: user.uid,
          email: user.email.slice(0, 200),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      );
    } catch (err) {
      if (err instanceof Error && !err.message.includes('PERMISSION_DENIED')) {
        handleFirestoreError(err, OperationType.WRITE, privatePath);
      }
    }
  }
}

export async function saveGameScoreToFirestore(input: {
  playerName: string;
  score: number;
  wave: number;
  accuracy: number;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google to save scores.');
  const id = makeDocId('score');
  const path = `gameScores/${id}`;
  try {
    await setDoc(doc(db, 'gameScores', id), {
      uid: user.uid,
      playerName: input.playerName.slice(0, 80) || 'Player',
      score: Math.max(0, Math.min(10000000, Math.round(input.score))),
      wave: Math.max(1, Math.min(1000, Math.round(input.wave))),
      accuracy: Math.max(0, Math.min(100, Math.round(input.accuracy))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserGameScores(): Promise<FirestoreGameScore[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'gameScores';
  try {
    const q = query(
      collection(db, 'gameScores'),
      where('uid', '==', user.uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        uid: String(d.data().uid),
        playerName: String(d.data().playerName),
        score: Number(d.data().score),
        wave: Number(d.data().wave),
        accuracy: Number(d.data().accuracy),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAiSessionToFirestore(input: {
  title: string;
  model: string;
  useSearch: boolean;
  summary: string;
  messageCount: number;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google to save AI sessions.');
  const id = makeDocId('ai');
  const path = `aiSessions/${id}`;
  try {
    await setDoc(doc(db, 'aiSessions', id), {
      uid: user.uid,
      title: input.title.slice(0, 160) || 'Strategy Session',
      model: input.model.slice(0, 80),
      useSearch: Boolean(input.useSearch),
      summary: input.summary.slice(0, 4000),
      messageCount: Math.max(1, Math.min(500, Math.round(input.messageCount))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserAiSessions(): Promise<FirestoreAiSession[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'aiSessions';
  try {
    const q = query(
      collection(db, 'aiSessions'),
      where('uid', '==', user.uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      uid: String(d.data().uid),
      title: String(d.data().title),
      model: String(d.data().model),
      useSearch: Boolean(d.data().useSearch),
      summary: String(d.data().summary),
      messageCount: Number(d.data().messageCount),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteUserAiSession(id: string): Promise<void> {
  const path = `aiSessions/${id}`;
  try {
    await deleteDoc(doc(db, 'aiSessions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAudioPresetToFirestore(input: {
  name: string;
  bpm: number;
  scale: string;
  mood: string;
  pattern: number[];
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google to save audio presets.');
  const id = makeDocId('audio');
  const path = `audioPresets/${id}`;
  try {
    await setDoc(doc(db, 'audioPresets', id), {
      uid: user.uid,
      name: input.name.slice(0, 100) || 'Brand Loop',
      bpm: Math.max(60, Math.min(180, Math.round(input.bpm))),
      scale: input.scale.slice(0, 40),
      mood: input.mood.slice(0, 40),
      pattern: input.pattern.slice(0, 16).map((v) => Math.round(v)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserAudioPresets(): Promise<FirestoreAudioPreset[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'audioPresets';
  try {
    const q = query(
      collection(db, 'audioPresets'),
      where('uid', '==', user.uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      uid: String(d.data().uid),
      name: String(d.data().name),
      bpm: Number(d.data().bpm),
      scale: String(d.data().scale),
      mood: String(d.data().mood),
      pattern: Array.isArray(d.data().pattern) ? d.data().pattern.map(Number) : [],
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveJsonExportRecord(input: {
  fileName: string;
  sourceFormat: string;
  recordCount: number;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in with Google to save JSON conversion records.');
  const id = makeDocId('json');
  const path = `jsonExports/${id}`;
  try {
    await setDoc(doc(db, 'jsonExports', id), {
      uid: user.uid,
      fileName: input.fileName.slice(0, 180) || 'converted.json',
      sourceFormat: input.sourceFormat.slice(0, 40) || 'text',
      recordCount: Math.max(0, Math.min(1000000, Math.round(input.recordCount))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserJsonExports(): Promise<FirestoreJsonExportRecord[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'jsonExports';
  try {
    const q = query(
      collection(db, 'jsonExports'),
      where('uid', '==', user.uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      uid: String(d.data().uid),
      fileName: String(d.data().fileName),
      sourceFormat: String(d.data().sourceFormat),
      recordCount: Number(d.data().recordCount),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
