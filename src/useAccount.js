import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';

export function useAccount() {
  const [user, setUser] = useState(null);
  const [recovering, setRecovering] = useState(false); // arrived from a password reset email

  useEffect(() => {
    if (!supabase) return undefined;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return { user, username: user?.user_metadata?.username ?? null, recovering, doneRecovering: () => setRecovering(false) };
}
