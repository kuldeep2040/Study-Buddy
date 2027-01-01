// Supporter's read-only view of a student's revision planner (owner's decision: the full list):
// what's due / late today and which are already done, then every topic with its progress.
// Same components as the student's Revise tab, with readOnly (no tick boxes, no rename/delete).
import { useCallback } from 'react';
import { getStudentRevisions } from '../../api/supporter.js';
import { usePolledData } from '../../hooks/usePolledData.js';
import TabStatus from './TabStatus.jsx';
import RevisionTodayCard from '../revise/RevisionTodayCard.jsx';
import TopicList from '../revise/TopicList.jsx';

export default function StudentRevisions({ studentId, studentName }) {
  const fetchPlan = useCallback((options) => getStudentRevisions(studentId, options), [studentId]);
  const { data, status } = usePolledData(fetchPlan, { intervalMs: 60000, cacheKey: `supporter:${studentId}:revisions` });

  return (
    <section className="flex flex-col gap-4" aria-label="Revision" data-testid="student-revisions">
      <h2 className="sr-only">Revision</h2>
      {!data ? (
        <TabStatus failed={status === 'error'} loadingText="Loading revisions…" errorText="Couldn't load the revision plan. It will try again shortly." />
      ) : (
        <>
          <RevisionTodayCard today={data.today} readOnly title="Due today" />
          <TopicList
            topics={data.topics}
            readOnly
            title="Topics"
            emptyText={`${studentName} hasn't added any topics yet. Topics they add for revision show up here.`}
          />
        </>
      )}
    </section>
  );
}
