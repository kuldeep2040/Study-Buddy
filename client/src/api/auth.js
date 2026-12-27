// Auth API calls. Each returns plain data (the user object), not the axios response.
import { api } from './client.js';

export async function getMe() {
  const { data } = await api.get('/auth/me');
  return data.user;
}

export async function signup({ name, email, password, role }) {
  const { data } = await api.post('/auth/signup', { name, email, password, role });
  return data.user;
}

export async function login({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password });
  return data.user;
}

/** Forgot password, step 1. Fails with a friendly message if there's no such account or the email couldn't be sent. */
export async function requestResetCode(email) {
  await api.post('/auth/forgot-password', { email });
}

/** Step 2: the emailed code + a new password. Logs in here, logs out every other device. */
export async function resetPassword({ email, code, newPassword }) {
  const { data } = await api.post('/auth/reset-password', { email, code, newPassword });
  return data.user;
}

/** Logged in (either role). Logs out every OTHER device; this one gets a fresh login cookie. */
export async function changePassword({ currentPassword, newPassword, keepPushEndpoint }) {
  const { data } = await api.post('/auth/change-password', { currentPassword, newPassword, keepPushEndpoint });
  return data.user;
}

export async function logout() {
  await api.post('/auth/logout');
}
