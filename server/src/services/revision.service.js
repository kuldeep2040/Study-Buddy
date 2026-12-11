// The spaced-revision planner: topics the student studied, and their revisions (1, 3, 7, 21 days).
// Schedule maths: utils/revisionSchedule.js. "Today" is always the IST calendar day.
//
// The student owns all of this (every query filters on his userId; someone else's id → 404).
// Supporters get a read-only copy through getRevisionPlan() (owner's decision: the full list).
import { Topic } from '../models/Topic.js';
import { Revision } from '../models/Revision.js';
import { Session } from '../models/Session.js';
import { AppError } from '../utils/AppError.js';
import { addDays, daysBetween, toIstDateString } from '../utils/time.js';
import { TOTAL_REVISIONS, dueDateFor } from '../utils/revisionSchedule.js';
import { findSubjectName } from './subject.service.js';

const MAX_TOPICS = 500; // a generous cap, so one account can't fill the database
const MAX_DAYS_BACK = 30; // "I studied it on…" can be up to 30 days ago
const UPCOMING_DAYS = 7;

const keyOf = (text) => text.trim().toLowerCase();
const duplicate = (subject, name) => new AppError(409, `You already have "${name}" in ${subject}`);

/** A revision as the app sees it: the topic's name and subject + how late it is. */
function revisionView(revision, topic, today) {
  return {
    id: revision._id.toString(),
    topicId: topic._id.toString(),
    subject: topic.subject,
    name: topic.name,
    step: revision.step,
    totalSteps: TOTAL_REVISIONS,
    dueDate: revision.dueDate,
    daysLate: Math.max(0, daysBetween(revision.dueDate, today)),
    doneOn: revision.doneOn,
  };
}

/** A topic with its whole schedule: what's done, what's next, mastered or not. */
function topicView(topic, revisions, today) {
  const mine = revisions.filter((r) => r.topicId.equals(topic._id)).sort((a, b) => a.step - b.step);
  const next = mine.find((r) => r.doneOn == null);
  return {
    id: topic._id.toString(),
    subject: topic.subject,
    name: topic.name,
    studiedOn: topic.studiedOn,
    stepsDone: mine.filter((r) => r.doneOn != null).length,
    totalSteps: TOTAL_REVISIONS,
    masteredOn: topic.masteredOn,
    next: next ? { id: next._id.toString(), step: next.step, dueDate: next.dueDate, daysLate: Math.max(0, daysBetween(next.dueDate, today)) } : null,
    revisions: mine.map((r) => ({ step: r.step, dueDate: r.dueDate, doneOn: r.doneOn })),
  };
}

async function findTopicOr404(userId, topicId) {
  const topic = await Topic.findOne({ _id: topicId, userId });
  if (!topic) throw new AppError(404, 'Topic not found');
  return topic;
}

// ---------------------------------------------------------------------------- reading

/**
 * "Revise today": every revision not done yet that is due today or earlier (late ones first),
 * the ones ticked today (so a mistaken tick can be undone), and how many are coming this week.
 */
export async function getRevisionsToday(userId, now = new Date()) {
  const today = toIstDateString(now);
  const [open, doneToday, upcoming] = await Promise.all([
    Revision.find({ userId, doneOn: null, dueDate: { $lte: today } }).sort({ dueDate: 1, createdAt: 1 }).lean(),
    Revision.find({ userId, doneOn: today }).sort({ doneAt: -1 }).lean(),
    Revision.countDocuments({ userId, doneOn: null, dueDate: { $gt: today, $lte: addDays(today, UPCOMING_DAYS) } }),
  ]);
  const topics = await Topic.find({ _id: { $in: [...open, ...doneToday].map((r) => r.topicId) } }).lean();
  const topicById = new Map(topics.map((t) => [t._id.toString(), t]));
  const view = (r) => (topicById.has(r.topicId.toString()) ? revisionView(r, topicById.get(r.topicId.toString()), today) : null);
  return {
    date: today,
    due: open.map(view).filter(Boolean),
    doneToday: doneToday.map(view).filter(Boolean),
    upcomingThisWeek: upcoming,
  };
}

/** All topics with their schedules, newest first. */
export async function listTopics(userId, now = new Date()) {
  const today = toIstDateString(now);
  const [topics, revisions] = await Promise.all([
    Topic.find({ userId }).sort({ createdAt: -1 }).lean(),
    Revision.find({ userId }).lean(),
  ]);
  return topics.map((topic) => topicView(topic, revisions, today));
}

/** Read-only for a linked supporter (requireLinkedStudent has checked the link): today + all topics. */
export async function getRevisionPlan(studentId, now = new Date()) {
  const [today, topics] = await Promise.all([getRevisionsToday(studentId, now), listTopics(studentId, now)]);
  return { today, topics };
}

// ---------------------------------------------------------------------------- changing (student only)

/**
 * Adds a topic and schedules its first revision for the day after it was studied.
 * `sessionId` (from "What did you cover?" after a session): must be his own session, and the
 * topic then counts as studied on that session's day.
 */
export async function addTopic(userId, { subject: requestedSubject, name, studiedOn, sessionId }, now = new Date()) {
  const today = toIstDateString(now);

  const subject = await findSubjectName(userId, requestedSubject);
  if (!subject) throw new AppError(400, 'Please pick one of your subjects');

  let day = studiedOn ?? today;
  if (sessionId) {
    const session = await Session.findOne({ _id: sessionId, userId }).select('startTime').lean();
    if (!session) throw new AppError(404, 'Session not found');
    day = toIstDateString(session.startTime); // a session counts for the day it started
  }
  if (day > today) throw new AppError(400, "The study day can't be in the future");
  if (daysBetween(day, today) > MAX_DAYS_BACK) throw new AppError(400, `The study day must be within the last ${MAX_DAYS_BACK} days`);

  if ((await Topic.countDocuments({ userId })) >= MAX_TOPICS) {
    throw new AppError(400, `You can have at most ${MAX_TOPICS} topics. Delete some mastered ones first.`);
  }

  let topic;
  try {
    topic = await Topic.create({
      userId,
      subject,
      name,
      subjectKey: keyOf(subject),
      nameKey: keyOf(name),
      studiedOn: day,
      source: sessionId ? 'session' : 'revise',
      sessionId: sessionId ?? null,
    });
  } catch (error) {
    if (error.code === 11000) throw duplicate(subject, name); // same subject + name already exists
    throw error;
  }

  try {
    await Revision.create({ userId, topicId: topic._id, step: 1, dueDate: dueDateFor(1, day) });
  } catch (error) {
    await Topic.deleteOne({ _id: topic._id }); // never leave a topic without a schedule
    throw error;
  }
  return topicView(topic.toObject(), await Revision.find({ topicId: topic._id }).lean(), today);
}

/** Renames a topic (the schedule stays as it is). */
export async function renameTopic(userId, topicId, name, now = new Date()) {
  const topic = await findTopicOr404(userId, topicId);
  topic.name = name;
  topic.nameKey = keyOf(name);
  try {
    await topic.save();
  } catch (error) {
    if (error.code === 11000) throw duplicate(topic.subject, name);
    throw error;
  }
  return topicView(topic.toObject(), await Revision.find({ topicId: topic._id }).lean(), toIstDateString(now));
}

/** Deletes a topic and all its revisions. */
export async function deleteTopic(userId, topicId) {
  const topic = await findTopicOr404(userId, topicId);
  await Revision.deleteMany({ topicId: topic._id, userId });
  await topic.deleteOne();
  return { deleted: true };
}

/**
 * Ticks a revision done today, then schedules the next one (counted from TODAY, even if this one
 * was late), or marks the topic mastered after the 4th. Only due (or late) revisions can be ticked.
 */
export async function markRevisionDone(userId, revisionId, now = new Date()) {
  const today = toIstDateString(now);
  const existing = await Revision.findOne({ _id: revisionId, userId }).lean();
  if (!existing) throw new AppError(404, 'Revision not found');
  if (existing.doneOn) throw new AppError(409, 'This revision is already done');
  if (existing.dueDate > today) throw new AppError(409, "This revision isn't due yet");

  // "Only if still not done": two taps at once → only one wins.
  const done = await Revision.findOneAndUpdate(
    { _id: revisionId, userId, doneOn: null },
    { $set: { doneOn: today, doneAt: now } },
    { returnDocument: 'after' },
  );
  if (!done) throw new AppError(409, 'This revision is already done');

  if (done.step < TOTAL_REVISIONS) {
    try {
      await Revision.create({ userId, topicId: done.topicId, step: done.step + 1, dueDate: dueDateFor(done.step + 1, today) });
    } catch (error) {
      if (error.code !== 11000) throw error; // 11000: already scheduled — fine
    }
  } else {
    await Topic.updateOne({ _id: done.topicId, userId }, { $set: { masteredOn: today } });
  }
  return getRevisionsToday(userId, now);
}

/** Un-ticks a revision ticked TODAY (a mistaken tap): the next one is unscheduled again. */
export async function undoRevision(userId, revisionId, now = new Date()) {
  const today = toIstDateString(now);
  const existing = await Revision.findOne({ _id: revisionId, userId }).lean();
  if (!existing) throw new AppError(404, 'Revision not found');
  if (existing.doneOn !== today) throw new AppError(409, 'Only a revision ticked today can be undone');

  const undone = await Revision.findOneAndUpdate(
    { _id: revisionId, userId, doneOn: today },
    { $set: { doneOn: null, doneAt: null } },
    { returnDocument: 'after' },
  );
  if (!undone) throw new AppError(409, 'Only a revision ticked today can be undone');

  if (undone.step < TOTAL_REVISIONS) {
    // The next one can't be done yet (it's due at least 2 days later), so it's safe to remove.
    await Revision.deleteOne({ topicId: undone.topicId, userId, step: undone.step + 1, doneOn: null });
  } else {
    await Topic.updateOne({ _id: undone.topicId, userId }, { $set: { masteredOn: null } });
  }
  return getRevisionsToday(userId, now);
}
