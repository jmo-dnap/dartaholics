// One sign-in per player spot, so several people can be logged in on one device.
// Spot 1 is the main account; spots 2 to 4 each keep their own separate sign-in.
import { createClient } from '@supabase/supabase-js';
import { supabase, url, key } from './supabase.js';

const made = [];
export function clientFor(seat) {
  if (!supabase) return null;
  if (seat === 0) return supabase;
  made[seat] ??= createClient(url, key, { auth: { storageKey: `dartaholics.seat.${seat}`, detectSessionInUrl: false } });
  return made[seat];
}

// The client currently signed in as this user, or null.
export async function clientOf(userId) {
  for (let seat = 0; seat < 4; seat++) {
    const client = clientFor(seat);
    const { data } = await client.auth.getSession();
    if (data.session?.user.id === userId) return client;
  }
  return null;
}
