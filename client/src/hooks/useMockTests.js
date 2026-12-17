// The student's mock tests + add / edit / delete. Every change re-loads the list from the server,
// so what's shown is always what's saved. add / update / remove throw, so the form can show the error.
import { useCallback } from 'react';
import * as mockTestsApi from '../api/mockTests.js';
import { getErrorMessage } from '../api/client.js';
import { usePolledData } from './usePolledData.js';

export function useMockTests() {
  const polled = usePolledData(mockTestsApi.listMockTests, { intervalMs: 300000, cacheKey: 'mockTests' });
  const { setData } = polled;

  const reload = useCallback(async () => setData(await mockTestsApi.listMockTests()), [setData]);

  return {
    tests: polled.data,
    status: polled.status === 'error' && polled.data ? 'ready' : polled.status,
    error: polled.error ? getErrorMessage(polled.error) : '',
    retry: polled.refresh,
    add: useCallback(
      async (body) => {
        const test = await mockTestsApi.addMockTest(body);
        await reload();
        return test;
      },
      [reload],
    ),
    update: useCallback(
      async (testId, body) => {
        const test = await mockTestsApi.updateMockTest(testId, body);
        await reload();
        return test;
      },
      [reload],
    ),
    remove: useCallback(async (testId) => setData(await mockTestsApi.deleteMockTest(testId)), [setData]),
  };
}
