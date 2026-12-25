// The student's revision planner: "Revise today" + all topics, and every action on them.
// Re-checked every 5 minutes and when the app comes back to the front (a new day may have begun).
// Each action uses the server's answer right away; the topic list is then re-loaded quietly.
import { useCallback, useState } from 'react';
import * as revisionsApi from '../api/revisions.js';
import { getErrorMessage } from '../api/client.js';
import { usePolledData } from './usePolledData.js';
import { useTopicList } from './useTopicList.js';
import { todayIst } from '../utils/format.js';

export function useRevisionPlanner() {
  // Keys carry the date: what's due / how late changes at midnight. Same key as Home's RevisionDueCard.
  const istDay = todayIst();
  const today = usePolledData(revisionsApi.getRevisionsToday, { intervalMs: 300000, cacheKey: `revisions:today:${istDay}` });
  const topics = useTopicList();
  const [busyId, setBusyId] = useState(null); // the revision being ticked / un-ticked
  const [error, setError] = useState('');

  const { setData: setToday, refresh: refreshToday } = today;
  const { refresh: refreshTopics, addTopic: addToList, deleteTopic: deleteFromList } = topics;

  const tick = useCallback(
    async (apiCall, revisionId) => {
      setBusyId(revisionId);
      setError('');
      try {
        setToday(await apiCall(revisionId));
        refreshTopics();
      } catch (err) {
        setError(getErrorMessage(err));
        refreshToday(); // e.g. done on another device meanwhile → show the real state
      } finally {
        setBusyId(null);
      }
    },
    [setToday, refreshToday, refreshTopics],
  );
  const markDone = useCallback((id) => tick(revisionsApi.markRevisionDone, id), [tick]);
  const undo = useCallback((id) => tick(revisionsApi.undoRevision, id), [tick]);

  // These throw, so the form that called them can show the message.
  const afterChange = useCallback(() => {
    refreshTopics();
    refreshToday();
  }, [refreshTopics, refreshToday]);
  const addTopic = useCallback(
    async (body) => {
      const topic = await addToList(body);
      refreshToday();
      return topic;
    },
    [addToList, refreshToday],
  );
  const renameTopic = useCallback(async (id, name) => { await revisionsApi.renameTopic(id, name); afterChange(); }, [afterChange]);
  const deleteTopic = useCallback(async (id) => { await deleteFromList(id); refreshToday(); }, [deleteFromList, refreshToday]);

  return { today, topics, busyId, error, markDone, undo, addTopic, renameTopic, deleteTopic };
}
