// Boosts the STUDENT received from supporters. (Supporters send them via api/supporter.js → sendBoost.)
import { api } from './client.js';

/** → { boosts: [{ id, text, supporterName, createdAt }] (≤10 unseen, newest first), total } */
export async function getMyBoosts({ signal } = {}) {
  const { data } = await api.get('/boosts', { signal });
  return data;
}

/** ✕ — hide these boosts. → { updated } */
export async function markBoostsSeen(ids) {
  const { data } = await api.post('/boosts/seen', { ids });
  return data;
}

/** ❤️ Thanks — hides it too, and the supporter gets a Telegram "thanks". */
export async function thankBoost(boostId) {
  const { data } = await api.post(`/boosts/${boostId}/thanks`);
  return data;
}
