import { loadBoard, tasksFor } from "@/lib/data/queries";
import { getActingUser } from "@/lib/data/acting-user";
import { Card, SectionHead, Empty } from "@/components/ui";
import { TaskLine } from "@/components/task-row";

export default async function ArchivePage() {
  const { users, tasks } = await loadBoard();
  const me = await getActingUser(users);
  if (!me) return null;   // the layout renders the connection message

  const finished = tasksFor(tasks, me.id)
    .filter((t) => t.status === "done")
    .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""));

  /* Grouped by day so it reads as a diary rather than a flat log. */
  const byDay = new Map<string, typeof finished>();
  finished.forEach((t) => {
    const day = t.completed_at?.slice(0, 10) ?? "Earlier";
    byDay.set(day, [...(byDay.get(day) ?? []), t]);
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[#3f3355]">Archive</h1>
      <p className="max-w-2xl text-[12.5px] text-[#6f6389]">
        Everything you finish is kept here rather than disappearing. Tick a task
        anywhere in the app and it lands in this list, dated.
      </p>

      {finished.length === 0 ? (
        <Card><Empty>Nothing archived yet — finish a task and it will appear here.</Empty></Card>
      ) : (
        [...byDay.entries()].map(([day, items]) => (
          <Card key={day}>
            <SectionHead title={day} count={items.length} />
            <div className="space-y-2">
              {items.map((t) => <TaskLine key={t.id} task={t} users={users} showWaiting={false} />)}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
