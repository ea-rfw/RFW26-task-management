"use client";

import { useEffect, useRef } from "react";
import { bootRfw } from "@/app/rfw-engine";

/* The v3 engine renders and updates its own DOM imperatively, so React must
   not manage the subtree underneath it — this div is deliberately left empty
   and handed over on mount. Doing it any other way means re-implementing the
   markup, which is exactly the drift this port exists to undo. */
export function RfwApp({ data }: { data: unknown }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (host.current) bootRfw(host.current, data);
  }, [data]);

  return <div ref={host} suppressHydrationWarning />;
}
