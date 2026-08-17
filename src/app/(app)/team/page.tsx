import { loadBoard, teamTasks } from "@/lib/data/queries";
import { getActingUser } from "@/lib/data/acting-user";
import { Card, SectionHead, Empty, Avatar } from "@/components/ui";
import { TaskLine } from "@/components/task-row";
import { NewTask } from "@/components/new-task";
import { PRIORITY_STYLES, LANE_STYLES } from "@/lib/colors";
import type { TaskPriority } from "@/types/db";

const ORDER: TaskPriority[] = ["p1", "p2", "p3", "p4"];

export default async function TeamPage() {
  const { users, tasks } = await loadBoard();
  const me = await getActingUser(users);
  if (!me) return null;   // the layout renders the connection message
  const board = teamTasks(tasks);

  const unassigned = board.filter((t) => t.assignees.length === 0);
  const assigned = board.filter((t) => t.assignees.length > 0);

  const done = board.filter((t) => t.status === "done").length;
  const inFlight = board.filter((t) => t.status === "in_progress").length;
  const stuck = board.filter((t) => t.status === "blocked" || t.status === "stuck").length;

  /* Open work per person, so the imbalance is visible rather than implied. */
  const load = users.map((u) => ({
    user: u,
    open: board.filter((t) => t.assignees.includes(u.id) && t.status !== "done").length,
  }));
  const peak = Math.max(1, ...load.map((l) => l.open));

  const laneRows = (Object.keys(LANE_STYLES) as (keyof typeof LANE_STYLES)[])
    .filter((l) => LANE_STYLES[l].team)
    .map((lane) => {
      const items = board.filter((t) => t.lane === lane);
      const complete = items.filter((t) => t.status === "done").length;
      return { lane, total: items.length, complete };
    })
    .filter((r) => r.total > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-[#3f3355]">Team</h1>
        <div className="flex-1" />
        <NewTask users={users} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Done this week", value: done, tone: "bg-[#e3f3e7] text-[#4f9d68]" },
          { label: "In flight", value: inFlight, tone: "bg-[#dbe8fb] text-[#5f96ee]" },
          { label: "Blocked or stuck", value: stuck, tone: "bg-[#fdeade] text-[#c2410c]" },
          { label: "Unassigned", value: unassigned.length, tone: "bg-[#f7f3fd] text-[#8b7fa3]" },
        ].map((s) => (
          <div key={s.label} className={`rounded-3xl p-4 ${s.tone}`}>
            <div className="text-[11.5px] font-semibold opacity-80">{s.label}</div>
            <div className="text-2xl font-extrabold">{s.value}</div>
          </div>
        ))}
      </div>

      <Card>
        <SectionHead title="Where each lane stands" hint="% of tasks done" />
        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {laneRows.map((r) => {
            const pct = Math.round((r.complete / r.total) * 100);
            return (
              <div key={r.lane}>
                <div className="flex items-baseline justify-between text-[12px]">
                  <span className="font-bold text-[#3f3355]">{LANE_STYLES[r.lane].label}</span>
                  <span className="font-bold text-[#9c90b5]">{pct}% · {r.complete}/{r.total}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#f7f3fd]">
                  <div className="h-full rounded-full bg-[#7c5fd3]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="my-4 border-t border-[#ece5f7]" />
        <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-[#6f6389]">
          Who&apos;s carrying what
        </div>
        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {load.map((l) => (
            <div key={l.user.id}>
              <div className="flex items-center justify-between text-[12px]">
                <span className="flex items-center gap-2 font-bold text-[#3f3355]">
                  <Avatar user={l.user} size={20} /> {l.user.name}
                </span>
                <span className="font-bold text-[#9c90b5]">{l.open} open</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#f7f3fd]">
                <div className="h-full rounded-full bg-[#9575e8]" style={{ width: `${(l.open / peak) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="rounded-3xl border-2 border-dashed border-[#ddd3ef] p-4">
        <SectionHead
          title="Unassigned"
          count={unassigned.length}
          hint="pinned for triage at the weekly meeting"
        />
        {unassigned.length ? (
          <div className="space-y-2">
            {unassigned.map((t) => <TaskLine key={t.id} task={t} users={users} />)}
          </div>
        ) : (
          <Empty>Nothing waiting for an owner.</Empty>
        )}
      </div>

      {ORDER.map((p) => {
        const group = assigned.filter((t) => t.priority === p);
        if (!group.length) return null;
        return (
          <Card key={p}>
            <SectionHead
              title={`${PRIORITY_STYLES[p].label} · ${PRIORITY_STYLES[p].word}`}
              count={group.length}
            />
            <div className="space-y-2">
              {group.map((t) => <TaskLine key={t.id} task={t} users={users} />)}
            </div>
          </Card>
        );
      })}

      <p className="px-2 text-[11px] text-[#9c90b5]">
        Viewing as {me.name}. Changes save to the database immediately.
      </p>
    </div>
  );
}
