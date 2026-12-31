import { useState } from 'react';
import { supabase } from './lib/supabase.js';
import { problemWith } from './lib/account.js';

const TITLE = { login: 'LOG IN', signup: 'SIGN UP', forgot: 'RESET PASSWORD', reset: 'NEW PASSWORD', me: 'YOUR ACCOUNT' };

async function send(mode, { username, email, password }) {
  if (mode === 'login') return supabase.auth.signInWithPassword({ email, password });
  if (mode === 'forgot') return supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
  if (mode === 'reset') return supabase.auth.updateUser({ password });
  const taken = await supabase.from('profiles').select('username').eq('username_key', username.toLowerCase()).maybeSingle();
  if (taken.error) return taken;
  if (taken.data) return { error: { message: 'That username is taken' } };
  return supabase.auth.signUp({ email, password, options: { data: { username }, emailRedirectTo: window.location.origin } });
}

export default function Account({ start, account, close }) {
  const [mode, setMode] = useState(start);
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const go = (next) => { setMode(next); setMessage(''); };
  const submit = async (e) => {
    e.preventDefault();
    const values = { ...form, email: form.email.trim(), username: form.username.trim() };
    const problem = problemWith(mode, values);
    if (problem) return setMessage(problem);
    setBusy(true);
    const { data, error } = await send(mode, values).catch(() => ({ error: { message: 'Could not connect. Try again.' } }));
    setBusy(false);
    if (error) return setMessage(error.message);
    if (mode === 'forgot') return setMessage('Check your email for a reset link.');
    if (mode === 'signup' && !data.session) return setMessage('Check your email to confirm your account.');
    return close();
  };
  const field = (name, label, type, auto) => (
    <label>{label}
      <input type={type} autoComplete={auto} value={form[name]} autoCapitalize="none"
        onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
    </label>
  );

  return (
    <div className="picker" role="dialog" aria-modal="true" aria-label={TITLE[mode]}>
      <header className="bar"><h1>{TITLE[mode]}</h1><button type="button" className="x" onClick={close} aria-label="Close">✕</button></header>
      {mode === 'me' ? (
        <div className="list account">
          <p>Signed in as <b>{account.username}</b></p>
          <p className="note">{account.user?.email}</p>
          <button type="button" className="ghost" onClick={async () => { await supabase.auth.signOut(); close(); }}>Log out</button>
        </div>
      ) : (
        <form className="list account" onSubmit={submit} noValidate>
          {mode === 'signup' && field('username', 'Username (shown in games)', 'text', 'username')}
          {mode !== 'reset' && field('email', 'Email', 'email', 'email')}
          {mode !== 'forgot' && field('password', mode === 'reset' ? 'New password' : 'Password', 'password', mode === 'login' ? 'current-password' : 'new-password')}
          {message && <p role="alert">{message}</p>}
          <button className="gold big" disabled={busy}>{busy ? 'ONE MOMENT' : TITLE[mode]}</button>
          {mode === 'login' && <button type="button" className="ghost" onClick={() => go('signup')}>New here? Sign up</button>}
          {mode === 'login' && <button type="button" className="link" onClick={() => go('forgot')}>Forgot password?</button>}
          {(mode === 'signup' || mode === 'forgot') && <button type="button" className="ghost" onClick={() => go('login')}>Back to log in</button>}
        </form>
      )}
    </div>
  );
}
