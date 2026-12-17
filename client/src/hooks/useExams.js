// The student's exams + add / edit / delete. Each change answers with fresh data, so the list is
// always what the server has. onChanged() lets the page refresh things that show the NEXT exam
// (Settings summary, Home chip) — they read it from /api/settings.
import { useCallback } from 'react';
import { addExam, deleteExam, listExams, updateExam } from '../api/exams.js';
import { getErrorMessage } from '../api/client.js';
import { usePolledData } from './usePolledData.js';
import { todayIst } from '../utils/format.js';

export function useExams({ onChanged } = {}) {
  const polled = usePolledData(listExams, { intervalMs: 300000, cacheKey: `exams:${todayIst()}` }); // daysLeft changes daily
  const { setData } = polled;

  const reload = useCallback(async () => {
    setData(await listExams());
    onChanged?.();
  }, [setData, onChanged]);

  return {
    exams: polled.data ?? [],
    status: polled.status === 'error' && polled.data ? 'ready' : polled.status,
    error: polled.error ? getErrorMessage(polled.error) : '',
    retry: polled.refresh,
    add: async (exam) => {
      await addExam(exam);
      await reload();
    },
    update: async (examId, changes) => {
      await updateExam(examId, changes);
      await reload();
    },
    remove: async (examId) => {
      setData(await deleteExam(examId));
      onChanged?.();
    },
  };
}
