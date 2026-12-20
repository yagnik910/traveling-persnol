import { useCallback, useEffect, useRef, useState } from 'react';
import { friendlyError, supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

const COLUMNS = 'id, name, mobile_number, going_date, staying_days, coming_date, flight_name, from_airport, to_airport, created_at, updated_at';

function isAuthProblem(error) {
  return /jwt|token.*expired|not authenticated/i.test(String(error?.message || ''));
}

export function useTravelRecords() {
  const { expireSession } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [live, setLive] = useState(false);
  const busy = useRef(false); // guards against duplicate submissions

  const handleError = useCallback(
    async (error, fallback) => {
      if (isAuthProblem(error)) {
        await expireSession();
      }
      return friendlyError(error, fallback);
    },
    [expireSession]
  );

  const refresh = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const { data, error } = await supabase
          .from('travel_records')
          .select(COLUMNS)
          .order('going_date', { ascending: false });
        if (error) throw error;
        setRecords(data ?? []);
        setLoadError('');
      } catch (err) {
        const message = await handleError(err, 'Could not load your travel records.');
        // A failed background refresh keeps showing the last good data instead of an error screen.
        if (!silent) setLoadError(message);
      } finally {
        setLoading(false);
      }
    },
    [handleError]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Live sync: when anyone adds, edits or deletes a record, every open screen reloads
  // from the database within a moment. Polling and focus refresh are a safety net in case
  // the realtime connection drops.
  useEffect(() => {
    let timer;
    const queue = () => {
      clearTimeout(timer);
      timer = setTimeout(() => refresh({ silent: true }), 250);
    };
    const channel = supabase
      .channel('travel_records_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'travel_records' }, queue)
      .subscribe((status) => setLive(status === 'SUBSCRIBED'));

    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh({ silent: true });
    };
    document.addEventListener('visibilitychange', onVisible);
    const poll = setInterval(onVisible, 20000);

    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
      supabase.removeChannel(channel);
    };
  }, [refresh]);

  // Re-sync when the connection returns.
  useEffect(() => {
    const onOnline = () => refresh({ silent: true });
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [refresh]);

  // Every write waits for Supabase to confirm, then re-reads from the database
  // so the UI always reflects the source of truth.
  const runWrite = useCallback(
    async (operation, failureMessage) => {
      if (busy.current) return { ok: false, message: 'Please wait, another save is in progress.' };
      busy.current = true;
      try {
        const { data, error } = await operation();
        if (error) throw error;
        // RLS silently filters rows it does not allow, so confirm a row was really affected.
        if (!data || data.length === 0) throw new Error('No matching record was changed.');
        await refresh({ silent: true });
        return { ok: true };
      } catch (err) {
        return { ok: false, message: await handleError(err, failureMessage) };
      } finally {
        busy.current = false;
      }
    },
    [refresh, handleError]
  );

  const createRecord = useCallback(
    (values) =>
      runWrite(
        () => supabase.from('travel_records').insert(values).select('id'),
        'Could not save the record. Nothing was saved.'
      ),
    [runWrite]
  );

  // Inserts many rows in ONE request, so it is all-or-nothing.
  const createMany = useCallback(
    (rows) =>
      runWrite(async () => {
        const res = await supabase.from('travel_records').insert(rows).select('id');
        if (!res.error && res.data?.length !== rows.length) {
          return { data: null, error: new Error('Not every record could be saved.') };
        }
        return res;
      }, 'Could not import the records. Nothing was saved.'),
    [runWrite]
  );

  const updateRecord = useCallback(
    (id, values) =>
      runWrite(
        () => supabase.from('travel_records').update(values).eq('id', id).select('id'),
        'Could not update the record. Your changes were not saved.'
      ),
    [runWrite]
  );

  const deleteRecord = useCallback(
    (id) =>
      runWrite(
        () => supabase.from('travel_records').delete().eq('id', id).select('id'),
        'Could not delete the record. It was not removed.'
      ),
    [runWrite]
  );

  return { records, loading, loadError, live, refresh, createRecord, createMany, updateRecord, deleteRecord };
}
