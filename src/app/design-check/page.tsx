import "@/styles/rfw.css";
import { DesignCheck } from "@/components/design-check";
import { notFound } from "next/navigation";
import { readFileSync } from "node:fs";

/* Renders the app from a JSON snapshot instead of the database, so the design
   can be checked in a browser from an environment that can't reach Supabase.
   Produce a snapshot with scripts/snapshot-board.md, then:

       RFW_FIXTURE=/path/to/engine-data.json npm run build && npm start

   Without the variable the route does not exist, so it is inert in production. */
export const dynamic = "force-dynamic";

export default function VerifyPage() {
  const path = process.env.RFW_FIXTURE;
  if (!path) notFound();
  return <DesignCheck data={JSON.parse(readFileSync(path, "utf8"))} />;
}
