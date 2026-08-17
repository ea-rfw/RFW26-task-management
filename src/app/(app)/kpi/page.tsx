import { loadBoard } from "@/lib/data/queries";
import { getActingUser } from "@/lib/data/acting-user";
import { Card, SectionHead } from "@/components/ui";
import { redirect } from "next/navigation";

/* The eleven KPIs, with the aggregation rule each one needs. Summing a
   point-in-time snapshot, or averaging weekly percentages, both produce
   quietly wrong numbers over multi-week windows. */
const KPIS = [
  { name: "Patients Seen", goal: "25", dir: "higher", owner: "Nataly", agg: "sum",
    src: "Calendar count — 30+ minute appointments only, excluding no-shows." },
  { name: "New Patients Scheduled", goal: "5", dir: "higher", owner: "Heather", agg: "sum",
    src: "One-hour, distinctly coloured intake blocks on the calendar." },
  { name: "Referral Sources Contacted", goal: "5", dir: "higher", owner: "Nataly", agg: "sum",
    src: "Manual log — not consistently tracked yet." },
  { name: "Referral Follow-ups", goal: "10", dir: "higher", owner: "Heather", agg: "sum", src: "Manual." },
  { name: "Referral Conversion %", goal: "60%", dir: "higher", owner: "Heather", agg: "manual",
    src: "Reported on Mondays; the calculation behind it was never written down.",
    tbd: "Formula not confirmed — entered by hand until the raw inputs are agreed." },
  { name: "Gross Collections", goal: "—", dir: "higher", owner: "Francis", agg: "sum",
    src: "Charting system weekly income plus the RFW finance sheet. Cash basis." },
  { name: "Outstanding Claims >30 Days", goal: "<20", dir: "lower", owner: "Asia", agg: "latest",
    src: "Point-in-time snapshot from the biller — never summed across weeks." },
  { name: "No-Shows", goal: "—", dir: "lower", owner: "Eulanne", agg: "sum",
    src: "Raw count from the same calendar as Patients Seen. Feeds the rate below." },
  { name: "Patient No-Show Rate", goal: "<5%", dir: "lower", owner: "Eulanne", agg: "computed",
    src: "No-Shows ÷ (Patients Seen + No-Shows) × 100, recomputed from summed raw counts." },
  { name: "Avg Days to New Patient Appt", goal: "<14", dir: "lower", owner: "Heather", agg: "average",
    src: "Undefined — needs a counting method before the number means anything.",
    tbd: "No counting method established yet." },
  { name: "Google Reviews", goal: "2", dir: "higher", owner: "Heather", agg: "sum",
    src: "Undefined — running total vs per-period delta is undecided.",
    tbd: "No counting method established yet." },
];

export default async function KpiPage() {
  const { users } = await loadBoard();
  const me = await getActingUser(users);
  if (!me) return null;   // the layout renders the connection message

  /* Between Jean and Nataly only. */
  if (me.role !== "super_admin") redirect("/");

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[#3f3355]">Practice KPIs</h1>
      <p className="max-w-2xl text-[12.5px] text-[#6f6389]">
        Jean fills these in once a week in one sitting, pulling each number from
        its owner. Nataly reads them. Two are computed and never entered by hand.
      </p>

      <Card>
        <SectionHead title="This week" count={`${KPIS.length} tracked`} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#ece5f7] text-left text-[10px] font-extrabold uppercase tracking-wider text-[#9c90b5]">
                <th className="py-2 pr-3">KPI</th>
                <th className="py-2 pr-3">This week</th>
                <th className="py-2 pr-3">Goal</th>
                <th className="py-2 pr-3">Aggregation</th>
                <th className="py-2">Owner</th>
              </tr>
            </thead>
            <tbody>
              {KPIS.map((k) => (
                <tr key={k.name} className="border-b border-[#ece5f7] align-top last:border-0">
                  <td className="py-3 pr-3">
                    <div className="font-bold text-[#3f3355]">{k.name}</div>
                    <div className="mt-0.5 max-w-[42ch] text-[11px] leading-snug text-[#9c90b5]">{k.src}</div>
                    {k.tbd && (
                      <div className="mt-1.5 rounded-lg bg-orange-50 px-2 py-1 text-[10.5px] font-semibold text-orange-700">
                        {k.tbd}
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <input
                      type="number"
                      disabled={k.agg === "computed"}
                      placeholder={k.agg === "computed" ? "derived" : "—"}
                      className="w-24 rounded-lg border border-[#ece5f7] px-2 py-1 text-[12.5px] disabled:bg-[#f7f3fd] disabled:text-[#9c90b5]"
                    />
                  </td>
                  <td className="py-3 pr-3 font-bold text-[#6f6389]">{k.goal}</td>
                  <td className="py-3 pr-3 text-[11.5px] text-[#9c90b5]">{k.agg}</td>
                  <td className="py-3 text-[12px] text-[#6f6389]">{k.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="rounded-2xl bg-orange-50 px-4 py-3 text-[11.5px] leading-relaxed text-orange-800">
        <b>Not yet storing entries.</b> The weekly time series needs its own tables
        (kpi_definitions and kpi_weekly_entries) before these numbers persist and
        trends can be calculated. Three KPIs also still need a definition — Referral
        Conversion has no agreed formula, and Avg Days to Appt and Google Reviews
        have no counting method.
      </div>
    </div>
  );
}
