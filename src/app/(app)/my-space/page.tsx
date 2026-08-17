import { loadBoard, tasksFor, routinesFor, dueByToday } from "@/lib/data/queries";
import { getActingUser } from "@/lib/data/acting-user";
import { Card, SectionHead, Empty } from "@/components/ui";
import { TaskLine } from "@/components/task-row";
import { NewTask } from "@/components/new-task";
import { LANE_STYLES } from "@/lib/colors";
import type { TaskLane } from "@/types/db";

/* The My Space tabs are groupings of lanes, not a separate taxonomy. */
const AREAS: { label: string; lanes: TaskLane[] }[] = [
  { label: "Business", lanes: ["admin", "compliance", "financial", "practice", "supplements", "marketing", "non_profit"] },
  { label: "Technical", lanes: ["technical"] },
  { label: "Legal", lanes: ["legal"] },
  { label: "Personal", lanes: ["personal"] },
  { label: "Household", lanes: ["household"] },
];

export default async function MySpacePage() {
  const { users, tasks } = await loadBoard();
  const me = await getActingUser(users);
  if (!me) return null;   // the layout renders the connection message

  const mine = tasksFor(tasks, me.id);
  const today = dueByToday(mine);
  const routines = routinesFor(tasks, me.id);

  const fromTeam = mine.filter((t) => !t.space);
  const own = mine.filter((t) => t.space === me.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-[#3f3355]">My Space</h1>
        <span className="text-[12px] text-[#9c90b5]">
          {fromTeam.length} from the team · {own.length} your own
        </span>
        <div className="flex-1" />
        <NewTask users={users} defaultSpace={me.id} defaultLane="personal" defaultAssignee={me.id} />
      </div>

      {routines.length > 0 && (
        <Card>
          <SectionHead title="Recurring checklists" count={routines.length} hint="your routine" />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {routines.map((r) => (
              <div key={r.id} className="rounded-2xl bg-[#faf7fd] px-3 py-2 text-[12.5px] text-[#3f3355]">
                {r.title}
                {r.description && (
                  <div className="mt-0.5 text-[10.5px] text-[#9c90b5]">{r.description}</div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <SectionHead title="Today" count={today.length} />
        {today.length ? (
          <div className="space-y-2">{today.map((t) => <TaskLine key={t.id} task={t} users={users} />)}</div>
        ) : (
          <Empty>Nothing due today. Your boards below hold everything else.</Empty>
        )}
      </Card>

      {AREAS.map((area) => {
        const items = mine.filter((t) => area.lanes.includes(t.lane));
        if (!items.length) return null;
        return (
          <Card key={area.label}>
            <SectionHead
              title={area.label}
              count={items.length}
              right={
                <NewTask
                  users={users}
                  defaultSpace={me.id}
                  defaultLane={area.lanes[0]}
                  defaultAssignee={me.id}
                  label={`Add to ${area.label}`}
                />
              }
            />
            <div className="space-y-2">
              {items.map((t) => <TaskLine key={t.id} task={t} users={users} />)}
            </div>
          </Card>
        );
      })}

      {mine.length === 0 && <Empty>Nothing assigned to you yet.</Empty>}
    </div>
  );
}
