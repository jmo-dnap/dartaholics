// Form checks, kept free of UI and network code so they can be tested.
export function problemWith(mode, { username = '', email = '', password = '' }) {
  if (mode === 'signup' && !/^[A-Za-z0-9_]{3,14}$/.test(username)) return 'Username: 3 to 14 letters, numbers or _';
  if (mode !== 'reset' && !/^\S+@\S+\.\S+$/.test(email)) return 'Enter your email address';
  if (mode !== 'forgot' && password.length < (mode === 'login' ? 1 : 8)) return mode === 'login' ? 'Enter your password' : 'Password needs 8 or more characters';
  return '';
}
