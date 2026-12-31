import { createClient } from '@supabase/supabase-js';

export const url = import.meta.env.VITE_SUPABASE_URL;
export const key = import.meta.env.VITE_SUPABASE_ANON_KEY; // the public key; row level security protects the data

// Null until the settings exist, which hides every login control.
export const supabase = url && key ? createClient(url, key) : null;
