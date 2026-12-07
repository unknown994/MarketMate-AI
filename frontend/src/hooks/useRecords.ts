import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import type { StoredRecord } from '../types';
import {
  listRecords,
  removeRecord,
  saveRecord,
  type CollectionName,
} from '../services/records';

export function useRecords<T extends StoredRecord>(collectionName: CollectionName) {
  const { user } = useAuth();
  const [records, setRecords] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!user) {
      setRecords([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setRecords(await listRecords<T>(user, collectionName));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load saved data.');
    } finally {
      setLoading(false);
    }
  }, [user, collectionName]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const save = useCallback(
    async (record: T) => {
      if (!user) throw new Error('Sign in before saving data.');
      const saved = await saveRecord(user, collectionName, record);
      setRecords((current) => [
        saved,
        ...current.filter((entry) => entry.id !== saved.id),
      ]);
      return saved;
    },
    [user, collectionName],
  );

  const remove = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Sign in before deleting data.');
      await removeRecord(user, collectionName, id);
      setRecords((current) => current.filter((entry) => entry.id !== id));
    },
    [user, collectionName],
  );

  return { records, loading, error, refresh, save, remove };
}
