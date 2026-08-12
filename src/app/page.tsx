import Link from "next/link";

/* Landing page. The three real pages (Dashboard, Team, My Space) are not built
   yet, so this points at the interactive design study — which does run on the
   real imported task list — and at sign-in for when the accounts are live. */
export default function Home() {
  return (
    <div className="min-h-screen bg-[#f5f1fb] px-6 py-12 text-[#3f3355]">
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <header className="rounded-3xl bg-gradient-to-br from-[#cdb9f2] to-[#f3d9ec] px-8 py-9">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] opacity-70">
            Responder First Wellness
          </p>
          <h1 className="mt-2 text-3xl font-bold leading-tight">RFW Task Space</h1>
          <p className="mt-2 max-w-lg text-sm opacity-80">
            One place for what&apos;s pressing today and this week, across the team
            and each person&apos;s own board.
          </p>
        </header>

        <Link
          href="/demo.html"
          className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
        >
          <div className="flex items-baseline gap-3">
            <h2 className="text-lg font-bold">Open the interactive walkthrough</h2>
            <span className="rounded-full bg-[#ece5fb] px-2.5 py-0.5 text-[10px] font-extrabold text-[#7c5fd3]">
              Live
            </span>
          </div>
          <p className="mt-2 text-sm text-[#6f6389]">
            The Dashboard, Team view and all five individual spaces, running on the
            real task list — 73 tasks and 38 recurring routines from the master
            sheet. Click through as any of the five people.
          </p>
          <p className="mt-3 text-xs text-[#9c90b5]">
            A design study: it holds state in the browser, so anything you change
            resets on refresh.
          </p>
        </Link>

        <div className="rounded-3xl bg-white p-7 shadow-sm ring-1 ring-black/5">
          <h2 className="text-lg font-bold">Sign in</h2>
          <p className="mt-2 text-sm text-[#6f6389]">
            Google sign-in is wired up, but the five accounts are still
            placeholders — real Workspace addresses need adding before anyone can
            get in.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-block rounded-full bg-[#7c5fd3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6b4fc0]"
          >
            Go to sign-in
          </Link>
        </div>

        <p className="px-2 text-xs text-[#9c90b5]">
          No patient or clinical data is stored in this tool by design — business
          operations, personal to-dos and household tasks only.
        </p>
      </main>
    </div>
  );
}
