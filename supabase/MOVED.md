# Database moved (6 Dec 2026)

Sparksite's tables and functions now live in the `sparksite` schema of the shared Supabase project
(`bcjudgwjteqgujhvbhpx`). The old standalone project (`vaimrdbditkagqacynrh`) is no longer used by the app.
The app selects the schema in `lib/supabase/config.ts` (`DB_SCHEMA`) and the middleware (`content-profile` header).
The files in `migrations/` describe the original `public` layout and are kept for history only.
