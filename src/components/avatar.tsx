import { AVATAR_COLORS } from "@/lib/colors";
import type { AppUser } from "@/types/db";

export function Avatar({
  user,
  size = "md",
}: {
  user: Pick<AppUser, "name" | "avatar_color" | "avatar_url"> | null;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClasses = { sm: "h-6 w-6 text-[10px]", md: "h-8 w-8 text-xs", lg: "h-12 w-12 text-base" };
  if (!user) {
    return (
      <div
        className={`flex items-center justify-center rounded-full bg-gray-200 text-gray-400 font-medium ${sizeClasses[size]}`}
        title="Unassigned"
      >
        ?
      </div>
    );
  }
  const color = AVATAR_COLORS[user.avatar_color]?.solid ?? "#a78bfa";
  return (
    <div
      className={`flex items-center justify-center rounded-full font-semibold text-white shadow-sm ${sizeClasses[size]}`}
      style={{ background: color }}
      title={user.name}
    >
      {user.name.charAt(0)}
    </div>
  );
}
