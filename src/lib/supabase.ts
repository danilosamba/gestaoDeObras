import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = 'https://xteyaaslwgeqempyonxx.supabase.co';
export const supabaseAnonKey = 'sb_publishable_hEjnuMr5jb16g6SuZBdrzg_L2h6DqP3';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
