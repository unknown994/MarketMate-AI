import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import type { SessionUser, StoredRecord } from '../types';
import { firestore } from '../lib/firebase';

export type CollectionName =
  | 'businesses'
  | 'campaigns'
  | 'generated_content'
  | 'audience_research'
  | 'offers'
  | 'campaign_metrics'
  | 'ai_recommendations';

function localKey(user: SessionUser, collectionName: CollectionName): string {
  return `marketmate:${user.uid}:${collectionName}`;
}

function readLocal<T extends StoredRecord>(
  user: SessionUser,
  collectionName: CollectionName,
): T[] {
  const raw = localStorage.getItem(localKey(user, collectionName));
  if (!raw) return [];
  try {
    return JSON.parse(raw) as T[];
  } catch {
    throw new Error(`Saved ${collectionName.replaceAll('_', ' ')} data could not be read.`);
  }
}

function writeLocal<T extends StoredRecord>(
  user: SessionUser,
  collectionName: CollectionName,
  records: T[],
): void {
  localStorage.setItem(localKey(user, collectionName), JSON.stringify(records));
}

export async function listRecords<T extends StoredRecord>(
  user: SessionUser,
  collectionName: CollectionName,
): Promise<T[]> {
  if (!firestore || user.isDemo) return readLocal<T>(user, collectionName);
  const snapshot = await getDocs(
    query(collection(firestore, collectionName), where('ownerId', '==', user.uid)),
  );
  return snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }) as T);
}

export async function saveRecord<T extends StoredRecord>(
  user: SessionUser,
  collectionName: CollectionName,
  record: T,
): Promise<T> {
  const id = record.id || crypto.randomUUID();
  const saved = { ...record, id, ownerId: user.uid, createdAt: record.createdAt ?? new Date().toISOString() };

  if (!firestore || user.isDemo) {
    const records = readLocal<T>(user, collectionName);
    const existingIndex = records.findIndex((entry) => entry.id === id);
    if (existingIndex >= 0) records[existingIndex] = saved as T;
    else records.unshift(saved as T);
    writeLocal(user, collectionName, records);
    return saved as T;
  }

  await setDoc(doc(firestore, collectionName, id), saved, { merge: true });
  return saved as T;
}

export async function removeRecord(
  user: SessionUser,
  collectionName: CollectionName,
  id: string,
): Promise<void> {
  if (!firestore || user.isDemo) {
    writeLocal(
      user,
      collectionName,
      readLocal<StoredRecord>(user, collectionName).filter((record) => record.id !== id),
    );
    return;
  }
  const records = await getDocs(
    query(
      collection(firestore, collectionName),
      where('ownerId', '==', user.uid),
      where('__name__', '==', id),
    ),
  );
  if (records.empty) return;
  await deleteDoc(doc(firestore, collectionName, records.docs[0].id));
}

export async function clearUserRecords(user: SessionUser): Promise<void> {
  const collections: CollectionName[] = [
    'businesses',
    'campaigns',
    'generated_content',
    'audience_research',
    'offers',
    'campaign_metrics',
    'ai_recommendations',
  ];
  if (!firestore || user.isDemo) {
    for (const name of collections) localStorage.removeItem(localKey(user, name));
    return;
  }
  for (const name of collections) {
    const records = await getDocs(
      query(collection(firestore, name), where('ownerId', '==', user.uid)),
    );
    await Promise.all(records.docs.map((entry) => deleteDoc(entry.ref)));
  }
}
