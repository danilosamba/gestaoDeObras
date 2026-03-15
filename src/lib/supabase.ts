import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xteyaaslwgeqempyonxx.supabase.co';
const supabaseAnonKey = 'sb_publishable_hEjnuMr5jb16g6SuZBdrzg_L2h6DqP3';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
