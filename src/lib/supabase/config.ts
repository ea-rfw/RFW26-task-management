/* The Vercel MCP surface has no tool for setting environment variables, so a
   deploy made from here would build with `undefined` for both values and every
   page would fail at request time. These literals are the fallback that keeps
   such a deploy working.

   Both are safe to have in the source: the anon key is a public, browser-side
   key by design — Next.js inlines it into the client bundle on every build, so
   anyone loading the site already has it. What guards the data is Row Level
   Security, not the secrecy of this string.

   Note that during the testing period the `demo_open_*` policies in migration
   004 leave the tables open, so this key currently reads and writes. When those
   policies are dropped and sign-in is turned back on, set the two variables in
   the Vercel dashboard and delete this file's literals — `process.env` always
   wins over them. */
const FALLBACK_URL = "https://kwsduxlwcvlrnwmkffrm.supabase.co";
const FALLBACK_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3c2R1eGx3Y3Zscm53bWtmZnJtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzNjgwNzgsImV4cCI6MjEwMTk0NDA3OH0.T8L-3p89Xzcv0WHJxP6vVMY8O6wHmQVkB2DHjiUZ0l8";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || FALLBACK_URL;
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || FALLBACK_ANON_KEY;
