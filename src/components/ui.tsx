import { LANE_STYLES, PRIORITY_STYLES, STATUS_STYLES, AVATAR_COLORS } from "@/lib/colors";
import type { AppUser, TaskLane, TaskPriority, TaskStatus } from "@/types/db";

/* People are always a filled circle. Lanes and priorities are always chips.
   Keeping the forms distinct is what lets three colour systems coexist. */
export function Avatar({ user, size = 26 }: { user?: AppUser | null; size?: number }) {
  if (!user) {
    return (
      <span
        style={{ width: size, height: size }}
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#b7add0] text-[11px] font-bold text-white"
        title="Unassigned"
      >
        ?
      </span>
    );
  }
  const c = AVATAR_COLORS[user.avatar_color] ?? AVATAR_COLORS.purple;
  return (
    <span
      style={{ width: size, height: size, background: c.solid }}
      className="inline-flex shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
      title={user.name}
    >
      {user.name[0]}
    </span>
  );
}

export function AvatarStack({ users }: { users: AppUser[] }) {
  if (!users.length) return <Avatar user={null} size={22} />;
  return (
    <span className="flex -space-x-1.5">
      {users.map((u) => (
        <span key={u.id} className="ring-2 ring-white rounded-full">
          <Avatar user={u} size={22} />
        </span>
      ))}
    </span>
  );
}

export const Chip = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${className}`}>{children}</span>
);

export const LaneChip = ({ lane }: { lane: TaskLane }) => (
  <Chip className={LANE_STYLES[lane]?.chip ?? "bg-gray-100 text-gray-600"}>
    {LANE_STYLES[lane]?.label ?? lane}
  </Chip>
);

export const PriorityChip = ({ priority, long = false }: { priority: TaskPriority; long?: boolean }) => {
  const p = PRIORITY_STYLES[priority];
  return <Chip className={p.chip}>{long ? `${p.label} · ${p.word}` : p.label}</Chip>;
};

export const StatusChip = ({ status }: { status: TaskStatus }) => (
  <Chip className={STATUS_STYLES[status]?.chip ?? "bg-gray-100 text-gray-600"}>
    {STATUS_STYLES[status]?.label ?? status}
  </Chip>
);

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 ${className}`}>{children}</div>
  );
}

export function SectionHead({
  title, count, hint, right,
}: { title: string; count?: number | string; hint?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline gap-2">
      <h2 className="text-[15px] font-bold text-[#3f3355]">{title}</h2>
      {count !== undefined && (
        <span className="rounded-full bg-[#f7f3fd] px-2 py-0.5 text-[10.5px] font-bold text-[#9c90b5]">
          {count}
        </span>
      )}
      {hint && <span className="text-[11px] text-[#9c90b5]">{hint}</span>}
      <div className="flex-1" />
      {right}
    </div>
  );
}

export const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="py-3 text-[12.5px] text-[#9c90b5]">{children}</p>
);
