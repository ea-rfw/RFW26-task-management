import { loadBoard } from "@/lib/data/queries";
import { getActingUser } from "@/lib/data/acting-user";
import { Nav } from "@/components/nav";
import { PersonSwitcher } from "@/components/person-switcher";
import { NoData } from "@/components/no-data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { users } = await loadBoard();
  const me = await getActingUser(users);

  if (!me) {
    return (
      <div className="min-h-screen bg-[#f5f1fb] p-10">
        <NoData />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen gap-4 bg-[#f5f1fb] p-4">
      <Nav me={me} />
      <main className="min-w-0 flex-1 rounded-3xl bg-[#fdfcff] p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex-1" />
          <PersonSwitcher users={users} meId={me.id} />
        </div>
        {children}
      </main>
    </div>
  );
}
