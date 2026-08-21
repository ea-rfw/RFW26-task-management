"use client";

import { RfwApp } from "@/components/rfw-app";
import type { EngineData } from "@/lib/data/engine-data";

/* Runs the app with the database swapped for a recorder, so the operations
   the sync bridge produces can be inspected from an environment that cannot
   reach Supabase. Reached only via the RFW_FIXTURE route. */
export function DesignCheck({ data }: { data: EngineData }) {
  async function record(ops: unknown[]) {
    const w = window as unknown as { __ops?: unknown[] };
    (w.__ops ||= []).push(...ops);
    return { created: {} };
  }
  return <RfwApp data={data} persist={record as never} />;
}
