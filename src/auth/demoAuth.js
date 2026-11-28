// DEMO MODE ONLY — client-side auth, not secure, do not use for production.

const CREDENTIALS_KEY = 'demo_admin_credentials';
const SESSION_KEY = 'demo_admin_session';

function readJson(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.error(`Unable to read demo auth data from localStorage (${key}).`, error);
    return null;
  }
}

function getCredentials() {
  const credentials = readJson(CREDENTIALS_KEY);
  if (
    !credentials ||
    typeof credentials.email !== 'string' ||
    typeof credentials.password !== 'string'
  ) {
    return null;
  }
  return credentials;
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Unable to write demo auth data to localStorage (${key}).`, error);
    throw new Error('Unable to save demo authentication data in this browser.');
  }
}

export function isAdminClaimed() {
  return Boolean(getCredentials());
}

export function getSession() {
  const credentials = getCredentials();
  const session = readJson(SESSION_KEY);
  if (
    !credentials ||
    !session ||
    session.email !== credentials.email ||
    typeof session.loginTimestamp !== 'string'
  ) {
    return null;
  }
  return session;
}

export function isLoggedIn() {
  return Boolean(getSession());
}

function createSession(email) {
  const session = { email, loginTimestamp: new Date().toISOString() };
  writeJson(SESSION_KEY, session);
  return session;
}

export function claimAdmin(email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Please enter a valid admin email ID.');
  }
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  if (getCredentials()) {
    throw new Error('Admin credentials are already configured.');
  }

  writeJson(CREDENTIALS_KEY, {
    email: normalizedEmail,
    password,
  });
  return createSession(normalizedEmail);
}

export function login(email, password) {
  const credentials = getCredentials();
  if (!credentials) return { status: 'setup-required' };

  if (
    email.trim().toLowerCase() !== credentials.email ||
    password !== credentials.password
  ) {
    return { status: 'invalid-credentials' };
  }

  return {
    status: 'authenticated',
    session: createSession(credentials.email),
  };
}

export function logout() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch (error) {
    console.error('Unable to clear the demo admin session.', error);
    throw new Error('Unable to sign out in this browser.');
  }
}

export function resetDemo() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.localStorage.removeItem(CREDENTIALS_KEY);
  } catch (error) {
    console.error('Unable to reset demo admin data.', error);
    throw new Error('Unable to reset demo data in this browser.');
  }
}
