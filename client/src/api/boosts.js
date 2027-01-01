// Boosts the STUDENT received from supporters. (Supporters send them via api/supporter.js → sendBoost.)
import { api } from './client.js';

/** → { boosts: [{ id, text, supporterName, createdAt }] (≤10 unseen, newest first), total,
 *     latestId (the last boost sent, seen or not) } */
export async function getMyBoosts({ signal } = {}) {
  const { data } = await api.get('/boosts', { signal });
  return data;
}

/** Boosts already answered or hidden, newest first. → { boosts: [{ id, text, supporterName, createdAt, reply (text | null) }], hasMore } */
export async function getEarlierBoosts(limit, { signal } = {}) {
  const { data } = await api.get('/boosts/earlier', { params: { limit }, signal });
  return data;
}

/** ✕ — hide these boosts. → { updated } */
export async function markBoostsSeen(ids) {
  const { data } = await api.post('/boosts/seen', { ids });
  return data;
}

/**
 * Reply once to a boost: { reply: 'thanks' | 'okay' } or { text } (own words, ≤120). Hides it too;
 * the supporter sees the reply in the app and on Telegram. → { reply: { kind, text, at } } (409 if already replied)
 */
export async function replyToBoost(boostId, body) {
  const { data } = await api.post(`/boosts/${boostId}/reply`, body);
  return data;
}
