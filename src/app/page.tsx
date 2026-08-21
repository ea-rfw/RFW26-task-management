import "@/styles/rfw.css";
import { RfwApp } from "@/components/rfw-app";

/* All five pages live in one document and are toggled by the rail, exactly as
   in the v3 design. That is the navigation the team already learned, so the
   port keeps it rather than splitting back into separate routes. */
export default function Page() {
  return <RfwApp />;
}
