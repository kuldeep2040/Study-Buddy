// The student's subject list + add / rename / delete. The server returns the full updated list
// after every change, so we simply replace our copy with it.
// Built-in subjects (from JEE / NEET / DSA exams) are locked. `topicsOnly` = a DSA-only student:
// their "subjects" are the DSA patterns (topics), and no subject editor is shown anywhere.
import { useCallback, useEffect, useRef, useState } from 'react';
import * as subjectsApi from '../api/subjects.js';
import { getErrorMessage } from '../api/client.js';
import { generationOf, readFresh, writeCache } from '../api/cache.js';

// Used on Home, Tests, Revise and Settings: remembered for 5 minutes so switching tabs doesn't
// load it again. Any subject change clears it (api/client.js), and the change's answer is shown.
const CACHE_KEY = 'subjects';
const FRESH_MS = 5 * 60 * 1000;

export function useSubjects() {
  const [cached] = useState(() => readFresh(CACHE_KEY, FRESH_MS));
  const [data, setData] = useState(cached?.data ?? { subjects: [], syllabuses: [] });
  const [status, setStatus] = useState(cached ? 'ready' : 'loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (reloadKey === 0 && cached) return undefined; // first open with a fresh copy: nothing to load
    let ignore = false;
    const generation = generationOf(CACHE_KEY);
    subjectsApi
      .listSubjects()
      .then((answer) => {
        writeCache(CACHE_KEY, answer, generation);
        if (ignore) return;
        setData(answer);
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
  const add = useCallback(async (name) => setData(await subjectsApi.addSubject(name)), []);
  const rename = useCallback(async (id, name) => setData(await subjectsApi.renameSubject(id, name)), []);
  const remove = useCallback(async (id) => setData(await subjectsApi.deleteSubject(id)), []);

  // Dragging a row in the editor: the list changes at once; the new order is saved in the background.
  // Only ONE save at a time, and moves made meanwhile are sent right after (newest order wins), so
  // quick moves can't arrive at the server in the wrong order.
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);
  const saving = useRef(false);
  const wanted = useRef(null);
  const [moveError, setMoveError] = useState('');
  const flush = useCallback(async () => {
    if (saving.current) return;
    saving.current = true;
    while (wanted.current) {
      const names = wanted.current;
      wanted.current = null;
      try {
        const answer = await subjectsApi.saveSubjectOrder(names);
        if (!wanted.current) setData(answer); // a newer order is waiting: keep what's on screen
      } catch (err) {
        wanted.current = null;
        setMoveError(getErrorMessage(err));
        setReloadKey((key) => key + 1); // show the order the server really has
      }
    }
    saving.current = false;
  }, []);
  // Move the subject at place `from` to place `to` (both counted from 0).
  const move = useCallback(
    (from, to) => {
      const list = [...dataRef.current.subjects];
      if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return;
      list.splice(to, 0, ...list.splice(from, 1));
      const next = { ...dataRef.current, subjects: list };
      dataRef.current = next;
      setData(next);
      setMoveError('');
      wanted.current = list.map((s) => s.name);
      flush();
    },
    [flush],
  );

  const { subjects, syllabuses } = data;
  const topicsOnly = syllabuses.length === 1 && syllabuses[0].key === 'dsa';
  return { subjects, syllabuses, topicsOnly, status, error, retry, add, rename, remove, move, moveError };
}
