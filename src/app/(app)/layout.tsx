import { createClient } from "@/lib/supabase/server";
import { requireAppUser } from "@/lib/data/current-user";
import { AppDataProvider } from "@/components/app-providers";
import { Nav } from "@/components/nav";
import type { AppUser } from "@/types/db";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const currentUser = await requireAppUser();
  const supabase = await createClient();
  const { data: users } = await supabase.from("users").select("*").order("name");

  return (
    <AppDataProvider currentUser={currentUser} users={(users as AppUser[]) ?? []}>
      <div className="flex min-h-screen gap-4 p-4">
        <Nav />
        <main className="min-w-0 flex-1 rounded-3xl bg-[#faf7fd] p-6 shadow-sm">{children}</main>
      </div>
    </AppDataProvider>
  );
}
