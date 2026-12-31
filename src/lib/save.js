// Stats wait in a queue on the device until they reach the database, so a bad connection loses nothing.
import { supabase } from './supabase.js';
import { clientOf } from './seats.js';

const KEY = 'dartaholics.pending';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (rows) => { try { localStorage.setItem(KEY, JSON.stringify(rows.slice(-100))); } catch { /* storage full or blocked */ } };
const same = (a, b) => a.user_id === b.user_id && a.match_id === b.match_id;

let running = null;
export function saveResults(rows = []) {
  if (rows.length) write([...read().filter((q) => !rows.some((r) => same(q, r))), ...rows]);
  if (!supabase) return Promise.resolve();
  running = (running ?? Promise.resolve()).then(async () => {
    for (const row of read()) {
      const client = await clientOf(row.user_id);
      if (!client) continue; // saved the next time they log in
      const { error } = await client.from('match_results').upsert(row, { onConflict: 'user_id,match_id', ignoreDuplicates: true });
      if (!error) write(read().filter((q) => !same(q, row)));
    }
  }).catch(() => {});
  return running;
}
