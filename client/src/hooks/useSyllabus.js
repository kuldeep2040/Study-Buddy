// The student's syllabus + the actions on it.
// Picking a status (setStatus) changes the screen AT ONCE (optimistic), then saves it in the
// background, one request per chapter at a time, so quick changes always end on the last pick.
// add / rename / remove / setHidden throw, so the caller can show the error.
import { useCallback, useRef, useState } from 'react';
import * as syllabusApi from '../api/syllabus.js';
import { getErrorMessage } from '../api/client.js';
import { replaceChapter } from '../utils/syllabus.js';
import { usePolledData } from './usePolledData.js';

export function useSyllabus() {
  const polled = usePolledData(syllabusApi.getSyllabus, { intervalMs: 300000, cacheKey: 'syllabus' });
  const { setData, refresh } = polled;
  const [tapError, setTapError] = useState('');
  const wanted = useRef(new Map()); // chapterId → the status the student's LATEST tap asks for
  const saving = useRef(new Set()); // chapterIds with a save on its way

  // Saves one chapter's wanted status. Only ONE request per chapter at a time: two requests sent
  // together can be finished by the server in either order (the older one could win). Statuses
  // picked meanwhile only change `wanted`; when the save is back, the newest wish is sent if needed.
  const saveStatus = useCallback(
    async (chapter) => {
      saving.current.add(chapter.id);
      try {
        for (;;) {
          const status = wanted.current.get(chapter.id);
          const saved = await syllabusApi.updateChapter(chapter.id, { status });
          if (wanted.current.get(chapter.id) !== status) continue; // changed again meanwhile
          wanted.current.delete(chapter.id);
          setData((current) => current && replaceChapter(current, saved));
          return;
        }
      } catch (err) {
        wanted.current.delete(chapter.id);
        setTapError(`Couldn't save "${chapter.name}": ${getErrorMessage(err)}`);
        refresh(); // show what is really saved
      } finally {
        saving.current.delete(chapter.id);
      }
    },
    [setData, refresh],
  );

  // Picking a status in a chapter's dropdown: shown at once, saved in the background.
  const setStatus = useCallback(
    (chapter, status) => {
      if ((wanted.current.get(chapter.id) ?? chapter.status) === status) return; // nothing changes
      wanted.current.set(chapter.id, status);
      setTapError('');
      setData((current) => current && replaceChapter(current, { id: chapter.id, status }));
      if (!saving.current.has(chapter.id)) saveStatus(chapter);
    },
    [setData, saveStatus],
  );

  const replaceWith = useCallback(async (request) => {
    const saved = await request;
    setData((current) => current && replaceChapter(current, saved));
  }, [setData]);

  return {
    syllabus: polled.data,
    status: polled.status === 'error' && polled.data ? 'ready' : polled.status,
    error: polled.error ? getErrorMessage(polled.error) : '',
    tapError,
    retry: refresh,
    setStatus,
    setHidden: useCallback((chapter, hidden) => replaceWith(syllabusApi.updateChapter(chapter.id, { hidden })), [replaceWith]),
    rename: useCallback((chapter, name) => replaceWith(syllabusApi.updateChapter(chapter.id, { name })), [replaceWith]),
    add: useCallback(async (body) => setData(await syllabusApi.addChapter(body)), [setData]),
    remove: useCallback(async (chapter) => setData(await syllabusApi.deleteChapter(chapter.id)), [setData]),
  };
}
