import "@/styles/rfw.css";
import { RfwApp } from "@/components/rfw-app";
import { loadEngineData } from "@/lib/data/engine-data";
import { NoData } from "@/components/no-data";

/* All five pages live in one document and are toggled by the rail, exactly as
   in the v3 design. That is the navigation the team already learned, so the
   port keeps it rather than splitting back into separate routes. */
export const dynamic = "force-dynamic";

export default async function Page() {
  const data = await loadEngineData();
  if (!data) {
    return (
      <div style={{ minHeight: "100vh", background: "#f5f1fb", padding: 40 }}>
        <NoData />
      </div>
    );
  }
  return <RfwApp data={data} />;
}
