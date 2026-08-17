import { loadBoard, tasksFor, dueByToday, routinesFor } from "@/lib/data/queries";
import { getActingUser } from "@/lib/data/acting-user";
import { Card, SectionHead, Empty } from "@/components/ui";
import { TaskLine } from "@/components/task-row";
import { NewTask } from "@/components/new-task";

export default async function DashboardPage() {
  const { users, tasks } = await loadBoard();
  const me = await getActingUser(users);
  if (!me) return null;   // the layout renders the connection message

  const mine = tasksFor(tasks, me.id);
  const open = mine.filter((t) => t.status !== "done");
  const today = dueByToday(mine);
  const doneToday = mine.filter(
    (t) => t.status === "done" && t.completed_at?.slice(0, 10) === new Date().toISOString().slice(0, 10)
  );
  /* Spare capacity, not another obligation — and never a repeat of Today. */
  const quickWins = open.filter(
    (t) => t.brain_power !== null && t.brain_power <= 2 && !today.some((x) => x.id === t.id)
  );
  const routines = routinesFor(tasks, me.id);
  const blocked = tasks.filter((t) => t.blocked_by.length > 0 && t.status !== "done" && !t.is_template);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-[#cdb9f2] to-[#f3d9ec] px-7 py-6">
        <h1 className="text-2xl font-bold text-[#3d2f56]">Good morning, {me.name}</h1>
        <p className="mt-1 text-[13.5px] text-[#3d2f56]/80">
          {today.length
            ? `${today.length} thing${today.length > 1 ? "s" : ""} due today. Everything else can wait.`
            : "Nothing is dated for today. Your boards below have the full picture."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Open tasks", value: open.length },
          { label: "Due today", value: today.length },
          { label: "Finished today", value: doneToday.length },
          { label: "Low-effort wins", value: quickWins.length },
        ].map((s) => (
          <div key={s.label} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <div className="text-[11.5px] font-semibold text-[#9c90b5]">{s.label}</div>
            <div className="text-2xl font-extrabold text-[#3f3355]">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card>
            <SectionHead title="Today" count={today.length} right={<NewTask users={users} defaultSpace={me.id} label="New" />} />
            {today.length ? (
              <div className="space-y-2">{today.map((t) => <TaskLine key={t.id} task={t} users={users} />)}</div>
            ) : (
              <Empty>
                Nothing here has a due date for today. Tasks appear once they&apos;re given
                a date — most of the imported list doesn&apos;t have one yet.
              </Empty>
            )}
          </Card>

          <Card>
            <SectionHead title="Quick wins" count={quickWins.length} hint="if you have the capacity" />
            {quickWins.length ? (
              <div className="space-y-2">{quickWins.slice(0, 6).map((t) => <TaskLine key={t.id} task={t} users={users} />)}</div>
            ) : (
              <Empty>No low-effort items right now.</Empty>
            )}
          </Card>

          <Card>
            <SectionHead title="Finished today" count={doneToday.length} />
            {doneToday.length ? (
              <div className="space-y-2">{doneToday.map((t) => <TaskLine key={t.id} task={t} users={users} />)}</div>
            ) : (
              <Empty>Nothing finished yet today.</Empty>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <SectionHead title="Recurring routines" count={routines.length} />
            {routines.length ? (
              <ul className="space-y-1.5">
                {routines.slice(0, 10).map((r) => (
                  <li key={r.id} className="flex items-center gap-2 text-[12.5px] text-[#3f3355]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#b7add0]" />
                    {r.title}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No routines assigned to you.</Empty>
            )}
          </Card>

          <Card>
            <SectionHead title="Waiting on someone" count={blocked.length} />
            {blocked.length ? (
              <ul className="space-y-1.5">
                {blocked.slice(0, 8).map((t) => (
                  <li key={t.id} className="text-[12.5px] text-[#3f3355]">
                    {t.title}
                    <div className="text-[10.5px] text-[#9c90b5]">waiting on another task</div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Nothing is stuck.</Empty>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
