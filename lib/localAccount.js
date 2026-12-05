export function readLocalSession() {
  try {
    const session = JSON.parse(localStorage.getItem('auth_session'));
    return session?.isLoggedIn && session.userId ? session : null;
  } catch {
    return null;
  }
}

export function readLocalUsers() {
  const users = JSON.parse(localStorage.getItem('auth_users') || '[]');
  if (!Array.isArray(users)) throw new Error('Invalid local accounts');
  return users;
}

async function derivePassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' }, key, 256);
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function protectLocalPassword(user, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await derivePassword(password, salt);
  const { password: legacyPassword, ...profile } = user;
  return { ...profile, passwordSalt: Array.from(salt), passwordHash };
}

export async function matchesLocalPassword(user, password) {
  if (!user) return false;
  if (!user.passwordHash) return user.password === password;
  return user.passwordHash === await derivePassword(password, new Uint8Array(user.passwordSalt));
}
