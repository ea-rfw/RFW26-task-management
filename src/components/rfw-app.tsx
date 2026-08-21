"use client";

import { useEffect, useRef } from "react";
import { bootRfw } from "@/app/rfw-engine";
import { applyOps } from "@/app/actions/sync";
import type { EngineData } from "@/lib/data/engine-data";

/* The v3 engine renders and updates its own DOM imperatively, so React must
   not manage the subtree underneath it — this div is deliberately left empty
   and handed over on mount. Doing it any other way means re-implementing the
   markup, which is exactly the drift this port exists to undo. */
export function RfwApp({
  data,
  persist = applyOps,
}: {
  data: EngineData;
  /* Overridable so the sync bridge can be exercised without a database. */
  persist?: typeof applyOps;
}) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!host.current) return;
    /* `persist` is what turns the design study into a real app: without it the
       engine keeps its changes in memory, which is how the mockup behaves. */
    bootRfw(host.current, { ...data, persist });
  }, [data, persist]);

  return <div ref={host} suppressHydrationWarning />;
}
