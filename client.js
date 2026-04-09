const SUPABASE_URL      = 'https://mdhycjkajadimgycfvyx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1kaHljamthamFkaW1neWNmdnl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU3NzAyODQsImV4cCI6MjA5MTM0NjI4NH0.lq57E7n4pJMluTRMaw6UaKlyfaUfuzhibeEJryyVZGI';

const { createClient } = window.supabase;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: {
    params: { eventsPerSecond: 30 },
  },
});
