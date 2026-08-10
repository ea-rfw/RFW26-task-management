import type { AvatarColor } from "@/types/db";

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

export const PRIORITY_STYLES: Record<string, { label: string; chip: string; dot: string }> = {
  asap: { label: "ASAP", chip: "bg-rose-100 text-rose-700", dot: "bg-rose-500" },
  high: { label: "High", chip: "bg-orange-100 text-orange-700", dot: "bg-orange-500" },
  medium: { label: "Medium", chip: "bg-amber-100 text-amber-700", dot: "bg-amber-400" },
  low: { label: "Low", chip: "bg-sky-100 text-sky-700", dot: "bg-sky-400" },
};

export const CATEGORY_STYLES: Record<string, { label: string; chip: string }> = {
  business: { label: "Business", chip: "bg-violet-100 text-violet-700" },
  personal: { label: "Personal", chip: "bg-pink-100 text-pink-700" },
  legal: { label: "Legal", chip: "bg-slate-200 text-slate-700" },
  household: { label: "Household", chip: "bg-teal-100 text-teal-700" },
};

export const STATUS_STYLES: Record<string, { label: string; chip: string }> = {
  todo: { label: "To do", chip: "bg-gray-100 text-gray-600" },
  in_progress: { label: "In progress", chip: "bg-blue-100 text-blue-700" },
  blocked: { label: "Blocked", chip: "bg-red-100 text-red-700" },
  stuck: { label: "Stuck", chip: "bg-yellow-100 text-yellow-700" },
  done: { label: "Done", chip: "bg-green-100 text-green-700" },
};
