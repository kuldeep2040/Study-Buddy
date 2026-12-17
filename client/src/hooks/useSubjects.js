// The student's subject list + add / rename / delete. The server returns the full updated list
// after every change, so we simply replace our copy with it.
import { useCallback, useEffect, useState } from 'react';
import * as subjectsApi from '../api/subjects.js';
import { getErrorMessage } from '../api/client.js';
import { generationOf, readFresh, writeCache } from '../api/cache.js';

// Used on Home, Tests, Revise and Settings: remembered for 5 minutes so switching tabs doesn't
// load it again. Any subject change clears it (api/client.js), and the change's answer is shown.
const CACHE_KEY = 'subjects';
const FRESH_MS = 5 * 60 * 1000;

export function useSubjects() {
  const [cached] = useState(() => readFresh(CACHE_KEY, FRESH_MS));
  const [subjects, setSubjects] = useState(cached?.data ?? []);
  const [status, setStatus] = useState(cached ? 'ready' : 'loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (reloadKey === 0 && cached) return undefined; // first open with a fresh copy: nothing to load
    let ignore = false;
    const generation = generationOf(CACHE_KEY);
    subjectsApi
      .listSubjects()
      .then((list) => {
        writeCache(CACHE_KEY, list, generation);
        if (ignore) return;
        setSubjects(list);
        setStatus('ready');
      })
      .catch((err) => {
        if (ignore) return;
        setError(getErrorMessage(err));
        setStatus('error');
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey, cached]);

  const retry = useCallback(() => {
    setStatus('loading');
    setReloadKey((key) => key + 1);
  }, []);

  // These throw on failure, so the form that called them can show the error message.
  const add = useCallback(async (name) => setSubjects(await subjectsApi.addSubject(name)), []);
  const rename = useCallback(async (id, name) => setSubjects(await subjectsApi.renameSubject(id, name)), []);
  const remove = useCallback(async (id) => setSubjects(await subjectsApi.deleteSubject(id)), []);

  return { subjects, status, error, retry, add, rename, remove };
}
