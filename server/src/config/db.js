// Connects Mongoose to MongoDB Atlas.
import mongoose from 'mongoose';
import { env } from './env.js';
import '../models/index.js'; // registers all models so syncIndexes() knows every index
import { SupportLink } from '../models/SupportLink.js';
import { Settings } from '../models/Settings.js';
import { Exam } from '../models/Exam.js';
import { SyllabusChapter } from '../models/SyllabusChapter.js';
import { builtinSectionsFor } from '../content/syllabus.js';
import { MAX_OWN_SUBJECTS, builtinFor } from '../services/subjectList.service.js';

export async function connectDB() {
  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 15000, // give up after 15s instead of hanging forever
  });

  // Make the indexes in MongoDB match exactly what our schemas declare
  // (e.g. the "only one active session per user" rule).
  await mongoose.syncIndexes();
  await activateLegacyRequests();
  await migrateSingleExam();
  await addChapterSubjectsToSettings();

  console.info(`✅ MongoDB connected (database "${mongoose.connection.name}")`);
}

/**
 * One-time data fix (2026-11-06): the "student accepts/declines" step was removed, so requests that
 * were still waiting become active links (the student sees "X is now your supporter").
 * Safe to run on every start: once nothing is 'pending', it changes nothing.
 */
async function activateLegacyRequests() {
  const result = await SupportLink.updateMany(
    { status: 'pending' },
    { $set: { status: 'active', activatedAt: new Date(), joinedNoticeSeen: false } },
  );
  if (result.modifiedCount > 0) console.info(`ℹ️ Activated ${result.modifiedCount} waiting supporter request(s)`);
}

/**
 * One-time data move (2026-12-14): a student's single exam (Settings.examName/examDate) becomes the
 * first entry of their exam list. Each Settings is done once (examsMigratedAt), so running this on
 * every start changes nothing after the first time, and an exam deleted later never comes back.
 */
export async function migrateSingleExam() {
  const pending = await Settings.find({ examsMigratedAt: { $exists: false }, examName: { $nin: ['', null] }, examDate: { $ne: null } })
    .select('userId examName examDate')
    .lean();
  let moved = 0;
  for (const settings of pending) {
    // The flag is claimed first, so two servers starting together can't both copy it.
    const claimed = await Settings.updateOne({ _id: settings._id, examsMigratedAt: { $exists: false } }, { $set: { examsMigratedAt: new Date() } });
    if (claimed.modifiedCount !== 1) continue;
    if (!(await Exam.exists({ userId: settings.userId, name: settings.examName, date: settings.examDate }))) {
      await Exam.create({ userId: settings.userId, name: settings.examName, date: settings.examDate });
      moved += 1;
    }
  }
  if (moved > 0) console.info(`ℹ️ Moved ${moved} exam(s) into the new exam list`);
}

/**
 * Data fix (2026-12-20, subjects and syllabus go hand in hand): a subject that so far only existed
 * through the student's own syllabus chapters becomes one of their own subjects, so it shows in the
 * study picker too. Built-in names (Physics, Two Pointers…) are skipped: those come from the exam.
 * Safe to run on every start: once every such subject is in Settings, it changes nothing.
 */
export async function addChapterSubjectsToSettings() {
  const allBuiltins = builtinSectionsFor(['jee', 'neet', 'dsa']);
  const rows = await SyllabusChapter.aggregate([
    { $match: { kind: 'custom' } },
    { $group: { _id: { userId: '$userId', subjectKey: '$subjectKey' }, subject: { $first: '$subject' } } },
  ]);
  for (const row of rows) {
    if (builtinFor(row.subject, allBuiltins)) continue;
    const settings = await Settings.findOne({ userId: row._id.userId });
    if (!settings || settings.subjects.length >= MAX_OWN_SUBJECTS) continue;
    if (settings.subjects.some((s) => s.name.trim().toLowerCase() === row._id.subjectKey)) continue;
    settings.subjects.push({ name: row.subject });
    await settings.save();
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
