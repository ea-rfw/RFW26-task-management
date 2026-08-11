import type { AvatarColor, TaskLane, TaskPriority } from "@/types/db";

export const AVATAR_COLORS: Record<
  AvatarColor,
  { solid: string; bg: string; text: string; ring: string; chip: string }
> = {
  green: {
    solid: "#7fb88f",
    bg: "bg-emerald-100",
    text: "text-emerald-700",
    ring: "ring-emerald-300",
    chip: "bg-emerald-100 text-emerald-700",
  },
  purple: {
    solid: "#a78bfa",
    bg: "bg-purple-100",
    text: "text-purple-700",
    ring: "ring-purple-300",
    chip: "bg-purple-100 text-purple-700",
  },
  blue: {
    solid: "#7dabf8",
    bg: "bg-blue-100",
    text: "text-blue-700",
    ring: "ring-blue-300",
    chip: "bg-blue-100 text-blue-700",
  },
  yellow: {
    solid: "#f3cc63",
    bg: "bg-amber-100",
    text: "text-amber-700",
    ring: "ring-amber-300",
    chip: "bg-amber-100 text-amber-700",
  },
  orange: {
    solid: "#f0a668",
    bg: "bg-orange-100",
    text: "text-orange-700",
    ring: "ring-orange-300",
    chip: "bg-orange-100 text-orange-700",
  },
};

/* Priority is a hot-to-cool ramp, so severity reads without reading the label.
   `word` carries the second vocabulary from Nataly's sheet. */
export const PRIORITY_STYLES: Record<
  TaskPriority,
  { label: string; word: string; chip: string; dot: string }
> = {
  p1: { label: "P1", word: "Urgent", chip: "bg-rose-100 text-rose-700", dot: "bg-rose-500" },
  p2: { label: "P2", word: "High", chip: "bg-orange-100 text-orange-700", dot: "bg-orange-500" },
  p3: { label: "P3", word: "Medium", chip: "bg-amber-100 text-amber-700", dot: "bg-amber-400" },
  p4: { label: "P4", word: "Low", chip: "bg-sky-100 text-sky-700", dot: "bg-sky-400" },
};

/* Lanes are always a text chip with a tinted background — never a filled
   circle, which is reserved for people. `team: false` never reaches the
   team board. */
export const LANE_STYLES: Record<
  TaskLane,
  { label: string; chip: string; team: boolean }
> = {
  admin:       { label: "Admin",       chip: "bg-violet-100 text-violet-700", team: true },
  legal:       { label: "Legal",       chip: "bg-slate-200 text-slate-700",   team: true },
  compliance:  { label: "Compliance",  chip: "bg-blue-100 text-blue-700",     team: true },
  financial:   { label: "Financial",   chip: "bg-teal-100 text-teal-700",     team: true },
  practice:    { label: "Practice",    chip: "bg-pink-100 text-pink-700",     team: true },
  supplements: { label: "Supplements", chip: "bg-lime-100 text-lime-700",     team: true },
  marketing:   { label: "Marketing",   chip: "bg-orange-100 text-orange-700", team: true },
  technical:   { label: "Technical",   chip: "bg-cyan-100 text-cyan-700",     team: true },
  non_profit:  { label: "Non-profit",  chip: "bg-rose-100 text-rose-700",     team: true },
  personal:    { label: "Personal",    chip: "bg-fuchsia-100 text-fuchsia-700", team: false },
  household:   { label: "Household",   chip: "bg-amber-100 text-amber-800",   team: false },
};

export const STATUS_STYLES: Record<string, { label: string; chip: string }> = {
  todo: { label: "To do", chip: "bg-gray-100 text-gray-600" },
  in_progress: { label: "In progress", chip: "bg-blue-100 text-blue-700" },
  blocked: { label: "Blocked", chip: "bg-red-100 text-red-700" },
  stuck: { label: "Stuck", chip: "bg-yellow-100 text-yellow-700" },
  done: { label: "Done", chip: "bg-green-100 text-green-700" },
};
