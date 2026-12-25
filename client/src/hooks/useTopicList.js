// The student's revision topics, with add / remove that show on screen at once.
// Shared by the Revise tab (useRevisionPlanner) and the after-session popup (CoverTopicForm).
import { useCallback } from 'react';
import * as revisionsApi from '../api/revisions.js';
import { usePolledData } from './usePolledData.js';
import { todayIst } from '../utils/format.js';

export function useTopicList() {
  // The key carries the date: what's next / how late changes at midnight.
  const polled = usePolledData(revisionsApi.listTopics, { intervalMs: 300000, cacheKey: `topics:${todayIst()}` });
  const { setData, refresh } = polled;

  // Both throw, so the caller can show the message. The reload also runs after a failure: "already
  // added" (409) or "not found" (404) means another device changed the list, so show the real one.
  const addTopic = useCallback(
    async (body) => {
      try {
        const topic = await revisionsApi.addTopic(body);
        setData((d) => d && { ...d, topics: [topic, ...d.topics.filter((t) => t.id !== topic.id)] });
        return topic;
      } finally {
        refresh();
      }
    },
    [setData, refresh],
  );
  const deleteTopic = useCallback(
    async (id) => {
      try {
        await revisionsApi.deleteTopic(id);
        setData((d) => d && { ...d, topics: d.topics.filter((t) => t.id !== id) });
      } finally {
        refresh();
      }
    },
    [setData, refresh],
  );

  return { ...polled, addTopic, deleteTopic };
}
