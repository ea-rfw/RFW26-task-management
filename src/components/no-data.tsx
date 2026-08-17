/* Shown when the users table comes back empty, which in practice means the
   database could not be reached. A blank 500 gives whoever is testing nothing
   to act on; this says what to check. */
export function NoData() {
  return (
    <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 shadow-sm ring-1 ring-black/5">
      <h1 className="text-lg font-bold text-[#3f3355]">Can&apos;t reach the database</h1>
      <p className="mt-3 text-[13px] leading-relaxed text-[#6f6389]">
        The app loaded, but no team members came back from Supabase. That usually
        means one of three things:
      </p>
      <ul className="mt-3 space-y-1.5 text-[12.5px] text-[#6f6389]">
        <li>· <b>NEXT_PUBLIC_SUPABASE_URL</b> or <b>NEXT_PUBLIC_SUPABASE_ANON_KEY</b> is missing where this is deployed</li>
        <li>· the Supabase project is paused</li>
        <li>· row level security is blocking reads for the anonymous key</li>
      </ul>
      <p className="mt-4 text-[11.5px] text-[#9c90b5]">
        The data itself is intact — this is a connection problem, not a data one.
      </p>
    </div>
  );
}
