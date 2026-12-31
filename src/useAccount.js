import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import { clientFor } from './lib/seats.js';

const nameOf = (user) => user?.user_metadata?.username ?? null;

// users[i] is whoever is signed in on player spot i, or null.
export function useSeats() {
  const [users, setUsers] = useState([null, null, null, null]);
  const [recovering, setRecovering] = useState(false); // arrived from a password reset email

  useEffect(() => {
    if (!supabase) return undefined;
    const subs = [0, 1, 2, 3].map((seat) => clientFor(seat).auth.onAuthStateChange((event, session) => {
      setUsers((all) => all.map((u, i) => (i === seat ? session?.user ?? null : u)));
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
    }).data.subscription);
    return () => subs.forEach((s) => s.unsubscribe());
  }, []);

  return { users, names: users.map(nameOf), recovering, doneRecovering: () => setRecovering(false) };
}
