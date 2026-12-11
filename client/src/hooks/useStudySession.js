// Everything about the student's study sessions: the running session, today's list, start and stop.
//
// The SERVER is the source of truth. On load (and whenever the tab becomes visible again) we ask
// it what's running — that's how a refresh, a closed tab, or a second device all "resume" correctly.
import { useCallback, useEffect, useRef, useState } from 'react';
import * as sessionsApi from '../api/sessions.js';
import { getErrorMessage } from '../api/client.js';
import { todayIst } from '../utils/format.js';

// The id of the session this device last saw running. If it's gone on the next check, we ask the
// server how it ended, so an auto-stop (long pause / 4 hours) gets explained instead of the timer
// just vanishing. localStorage = survives closing the app. Failing storage only loses that message.
const RUNNING_KEY = 'studybuddy:runningSessionId';
function readRunningId() {
  try {
    return localStorage.getItem(RUNNING_KEY);
  } catch {
    return null;
  }
}
function writeRunningId(id) {
  try {
    if (id) localStorage.setItem(RUNNING_KEY, id);
    else localStorage.removeItem(RUNNING_KEY);
  } catch {
    /* ignore */
  }
}

export function useStudySession() {
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState('');
  const [activeSession, setActiveSession] = useState(null);
  const [todaySessions, setTodaySessions] = useState([]);
  const [busy, setBusy] = useState(false); // true while Start/Stop is in progress
  // How far the phone's clock is from the server's (ms). Live timers add this to Date.now().
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedDate, setLoadedDate] = useState(null); // the IST day `todaySessions` belongs to
  // A session that ended while we weren't looking (auto-stopped) → { session, todayTotalMinutes, … }
  const [endedElsewhere, setEndedElsewhere] = useState(null);
  // Bumped by every Start/Pause/Resume/Stop. A reload that began BEFORE an action may answer AFTER
  // it, with the old state (e.g. "nothing running" just after Start) — such answers are dropped.
  const actionCount = useRef(0);
  const hasLoaded = useRef(false);

  const syncClock = (serverTime) => setClockOffsetMs(Date.parse(serverTime) - Date.now());

  // Load (or reload) from the server.
  useEffect(() => {
    // AbortController = a "cancel button" for requests. If this effect is cleaned up (component
    // closed, or a newer reload started), we cancel the old requests and ignore their answers.
    const controller = new AbortController();
    const { signal } = controller;
    const actionsBefore = actionCount.current;

    Promise.all([sessionsApi.getActiveSession({ signal }), sessionsApi.getTodaySessions({ signal })])
      .then(([active, today]) => {
        if (signal.aborted) return;
        if (actionCount.current !== actionsBefore) {
          // Out of date: an action happened meanwhile. Ask again if the screen has nothing to show yet.
          if (!hasLoaded.current) setReloadKey((key) => key + 1);
          return;
        }
        hasLoaded.current = true;
        setClockOffsetMs(Date.parse(today.serverTime) - Date.now());
        setActiveSession(active.session);
        setTodaySessions(today.sessions);
        setLoadedDate(today.date);
        setError('');
        setStatus('ready');

        // Remember what's running; if what we remembered is gone, find out how it ended.
        const rememberedId = readRunningId();
        writeRunningId(active.session?.id ?? null);
        if (!active.session && rememberedId) {
          sessionsApi
            .getSessionSummary(rememberedId)
            .then((summary) => {
              // Only auto-stops need explaining (a Stop on another device was the student's own tap).
              if (summary.session.status === 'auto-stopped') setEndedElsewhere(summary);
            })
            .catch(() => {}); // a nice extra — never break Home over it
        }
      })
      .catch((err) => {
        if (signal.aborted) return;
        setError(getErrorMessage(err));
        // If we already showed data, keep showing it; only show the error screen on first load.
        setStatus((current) => (current === 'ready' ? 'ready' : 'error'));
      });
    return () => controller.abort();
  }, [reloadKey]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  // Midnight (India time) while the app stays open → today's list and total start again.
  useEffect(() => {
    if (!loadedDate) return undefined;
    const id = setInterval(() => {
      if (todayIst() !== loadedDate) refresh();
    }, 30000);
    return () => clearInterval(id);
  }, [loadedDate, refresh]);

  const clearEndedElsewhere = useCallback(() => setEndedElsewhere(null), []);

  const retry = useCallback(() => {
    setStatus('loading');
    refresh();
  }, [refresh]);

  // Phone unlocked / tab switched back → the session may have changed elsewhere (other device,
  // auto-stop after 4h, a new day began). Quietly re-check.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [refresh]);

  const start = useCallback(
    async (subject, mode = 'normal') => {
      setBusy(true);
      setEndedElsewhere(null);
      actionCount.current += 1;
      try {
        const { session, serverTime } = await sessionsApi.startSession(subject, mode);
        actionCount.current += 1;
        syncClock(serverTime);
        setActiveSession(session);
        setTodaySessions((list) => [session, ...list]);
        writeRunningId(session.id);
        return session;
      } catch (err) {
        refresh(); // e.g. 409: already running on another device → show the real state
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );

  // Pause / Resume (and "Start next round" after a Pomodoro break) both return the updated session.
  const changeSession = useCallback(
    async (apiCall) => {
      setBusy(true);
      actionCount.current += 1;
      try {
        const { session, serverTime } = await apiCall();
        actionCount.current += 1;
        syncClock(serverTime);
        setActiveSession(session);
        setTodaySessions((list) => list.map((s) => (s.id === session.id ? session : s)));
        return session;
      } catch (err) {
        refresh(); // e.g. 409: already paused / auto-stopped meanwhile → show the real state
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );
  const pause = useCallback(() => changeSession(sessionsApi.pauseSession), [changeSession]);
  const resume = useCallback(() => changeSession(sessionsApi.resumeSession), [changeSession]);

  const stop = useCallback(async () => {
    setBusy(true);
    actionCount.current += 1;
    try {
      const result = await sessionsApi.stopSession();
      actionCount.current += 1;
      writeRunningId(null); // he stopped it himself: nothing to explain later
      syncClock(result.serverTime);
      setActiveSession(null);
      setTodaySessions((list) => list.map((s) => (s.id === result.session.id ? result.session : s)));
      return result; // { session, todayTotalMinutes, date, dailyGoalMinutes }
    } catch (err) {
      refresh(); // e.g. 404: it was already stopped (auto-stop or another device)
      throw err;
    } finally {
      setBusy(false);
    }
  }, [refresh]);

  return {
    status,
    error,
    activeSession,
    todaySessions,
    busy,
    clockOffsetMs,
    endedElsewhere,
    clearEndedElsewhere,
    start,
    pause,
    resume,
    stop,
    refresh,
    retry,
  };
}
