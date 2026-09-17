"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { zonedISO, mondayOf } from "@/lib/time";

/* Applies the operations the sync bridge computed from what actually changed.
   Each op names the rows it touches, so concurrent editors only collide when
   they genuinely edited the same thing. */

type Op = Record<string, unknown> & { op: string };

const STATUS_TO_DB: Record<string, string> = {
  todo: "todo",
  progress: "in_progress",
  blocked: "blocked",
  stuck: "stuck",
  done: "done",
};

const MONTHS: Record<string, number> = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6,
  Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};

/** The engine writes dates as "Aug 30"; the year is the one that keeps the
    date nearest to today, so a December entry made in January isn't filed
    eleven months in the past. */
function parseDue(due: unknown): string | null {
  if (typeof due !== "string" || !due.trim()) return null;
  const m = due.trim().match(/^([A-Za-z]{3})\s+(\d{1,2})$/);
  if (!m || !MONTHS[m[1]]) return null;
  const month = MONTHS[m[1]];
  const day = Number(m[2]);
  const today = zonedISO();
  let year = Number(today.slice(0, 4));
  const monthsAhead = month - Number(today.slice(5, 7));
  if (monthsAhead < -6) year += 1;
  if (monthsAhead > 6) year -= 1;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** "1h 30m" back to minutes. */
function parseEst(est: unknown): number | null {
  if (typeof est !== "string") return typeof est === "number" ? est : null;
  const m = est.match(/(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?/);
  if (!m) return null;
  const mins = (Number(m[1]) || 0) * 60 + (Number(m[2]) || 0);
  return mins || null;
}

/** When the routine should first come round, from today in Los Angeles. */
function nextDue(freq: string, rule: Record<string, unknown>): string {
  const today = zonedISO();
  if (freq === "daily") return today;

  if (freq === "weekly") {
    const want = Number(rule.dow ?? 1);
    const [y, m, d] = today.split("-").map(Number);
    const have = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    /* Later this week if the day is still ahead, otherwise next week. */
    return addDaysISO(today, (want - have + 7) % 7);
  }

  const day = Math.min(Number(rule.dom ?? 1), 28);
  const [y, m] = today.split("-").map(Number);
  const thisMonth = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  if (thisMonth >= today) return thisMonth;
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return `${ny}-${String(nm).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Monday of the current week in Los Angeles. */
const thisMonday = () => mondayOf(zonedISO());

export async function applyOps(ops: Op[]): Promise<{
  created: Record<string, string>;
  error?: string;
}> {
  const supabase = await createClient();
  const created: Record<string, string> = {};

  /* Slug -> user id. The engine speaks in slugs ("nataly"). */
  const { data: users } = await supabase.from("users").select("id, name");
  const idBySlug = new Map(
    (users ?? []).map((u) => [u.name.trim().toLowerCase().split(/\s+/)[0], u.id])
  );
  const uid = (who: unknown) =>
    typeof who === "string" ? idBySlug.get(who) ?? null : null;

  /* Engine task fields -> database columns. */
  function toRow(fields: Record<string, unknown>) {
    const row: Record<string, unknown> = {};
    if ("title" in fields) row.title = fields.title;
    if ("lane" in fields) row.lane = fields.lane;
    if ("pri" in fields) row.priority = fields.pri;
    if ("desc" in fields) row.description = fields.desc || null;
    if ("rank" in fields) row.order_index = fields.rank ?? 0;
    if ("bp" in fields) row.brain_power = fields.bp ?? null;
    if ("subs" in fields) row.steps = fields.subs || null;
    if ("unsorted" in fields) row.unsorted = !!fields.unsorted;
    if ("license" in fields) row.requires_license = !!fields.license;
    /* Prefer the real date the browser resolved. Re-deriving it here from a
       label like "Aug 30" would guess the year all over again, and the two
       guesses can disagree across a year boundary. */
    if ("dueISO" in fields && fields.dueISO) row.due_date = fields.dueISO;
    else if ("due" in fields) row.due_date = parseDue(fields.due);
    if ("est" in fields) row.est_time_minutes = parseEst(fields.est);
    if ("space" in fields) row.space = uid(fields.space);
    if ("who" in fields) row.assignee_id = uid(fields.who);
    if ("status" in fields) {
      const s = STATUS_TO_DB[String(fields.status)] ?? "todo";
      row.status = s;
      /* completed_at is what the archive, the streak and the weekly count all
         read, so it has to move with the status rather than be set by hand. */
      row.completed_at = s === "done" ? new Date().toISOString() : null;
    }
    return row;
  }

  /** The owners of a routine, however the op happened to spell them. */
  function ownerIds(op: Op): string[] {
    const raw = Array.isArray(op.who) ? op.who : [op.who];
    return [...new Set(raw.map(uid).filter((v): v is string => !!v))];
  }

  /** Rewrite the full assignee set for a task. */
  async function setAssignees(taskId: string, who: unknown, co: unknown) {
    const ids = [uid(who), ...String(co ?? "").split(",").filter(Boolean).map(uid)]
      .filter((v): v is string => !!v);
    await supabase.from("task_assignees").delete().eq("task_id", taskId);
    if (ids.length) {
      await supabase.from("task_assignees").insert(
        [...new Set(ids)].map((user_id) => ({ task_id: taskId, user_id }))
      );
    }
  }

  try {
    for (const op of ops) {
      switch (op.op) {
        case "task.create": {
          const fields = op.fields as Record<string, unknown>;
          const { data, error } = await supabase
            .from("tasks")
            .insert({ ...toRow(fields), is_template: false })
            .select("id")
            .single();
          if (error) throw error;
          created[String(op.tempKey)] = data.id;
          await setAssignees(data.id, fields.who, fields.co);
          break;
        }

        case "task.update": {
          const id = String(op.id);
          const fields = op.fields as Record<string, unknown>;
          const row = toRow(fields);
          if (Object.keys(row).length) {
            const { error } = await supabase.from("tasks").update(row).eq("id", id);
            if (error) throw error;
          }
          if ("who" in fields || "co" in fields) {
            await setAssignees(id, fields.who, fields.co);
          }
          break;
        }

        case "task.delete": {
          const { error } = await supabase.from("tasks").delete().eq("id", String(op.id));
          if (error) throw error;
          break;
        }

        case "comments.set": {
          /* This used to delete the task's comments and insert them again,
             which meant created_at fell back to now() for all of them: the
             entire history was re-stamped every time anyone edited anything.
             Each entry now carries an id the browser keeps, so the ones that
             already exist are matched rather than replaced, and an existing
             row's timestamp is never moved. */
          const taskId = String(op.taskId);
          const list = (op.list ?? []) as Record<string, unknown>[];

          const { data: existing } = await supabase
            .from("comments")
            .select("client_id, created_at")
            .eq("task_id", taskId);
          const stampOf = new Map(
            (existing ?? []).map((r) => [r.client_id as string, r.created_at as string])
          );

          const rows = list.map((c, i) => {
            /* An entry made before ids existed has none to send; it keeps its
               position so it is not duplicated on the next save. */
            const cid = typeof c.cid === "string" && c.cid ? c.cid : `legacy:${i}`;
            return {
              task_id: taskId,
              client_id: cid,
              user_id: uid(c.who),
              body: String(c.text ?? ""),
              is_system: !!c.sys,
              /* Whatever the row already says, then what the browser recorded
                 at the time, and only as a last resort the clock. */
              created_at: stampOf.get(cid)
                ?? (typeof c.at === "string" && c.at ? c.at : new Date().toISOString()),
            };
          });

          /* Only what the browser actually dropped gets removed. */
          const keep = new Set(rows.map((r) => r.client_id));
          const gone = [...stampOf.keys()].filter((id) => !keep.has(id));
          if (gone.length) {
            await supabase.from("comments").delete().eq("task_id", taskId).in("client_id", gone);
          }

          if (rows.length) {
            const { error } = await supabase
              .from("comments")
              .upsert(rows, { onConflict: "task_id,client_id" });
            if (error) throw error;
          }
          break;
        }

        case "stickies.set": {
          const owner = uid(op.who);
          if (!owner) break;
          const list = (op.list ?? []) as Record<string, unknown>[];
          await supabase.from("stickies").delete().eq("user_id", owner);
          if (list.length) {
            await supabase.from("stickies").insert(
              list.map((s, i) => ({
                user_id: owner,
                body: String(s.text ?? ""),
                tone: String(s.tone ?? "blue"),
                when_label: s.when ? String(s.when) : null,
                position: i,
              }))
            );
          }
          break;
        }

        case "notepad.set": {
          const owner = uid(op.who);
          if (!owner) break;
          await supabase.from("notepads").upsert({
            user_id: owner,
            body: String(op.body ?? ""),
            updated_at: new Date().toISOString(),
          });
          break;
        }

        case "focus.set": {
          const owner = uid(op.who);
          if (!owner) break;
          /* The bridge has already resolved the engine's integer ids to real
             task ids. */
          const ids = ((op.taskIds ?? []) as string[]).filter(Boolean);
          await supabase.from("focus_picks").delete().eq("user_id", owner);
          if (ids.length) {
            await supabase.from("focus_picks").insert(
              ids.map((task_id, i) => ({ user_id: owner, task_id, position: i }))
            );
          }
          break;
        }

        case "archive.set": {
          const owner = uid(op.who);
          if (!owner) break;
          const list = (op.list ?? []) as Record<string, unknown>[];
          const keep = list.map((a) => String(a.id ?? ""));

          /* Insert what's new and remove what was deleted, rather than
             rewriting the list: created_at is what dates each entry, and a
             blanket rewrite would move the whole diary to today. */
          const { data: existing } = await supabase
            .from("archive_entries")
            .select("client_id")
            .eq("user_id", owner);
          const have = new Set((existing ?? []).map((r) => r.client_id));

          const fresh = list.filter((a) => !have.has(String(a.id ?? "")));
          if (fresh.length) {
            await supabase.from("archive_entries").insert(
              fresh.map((a) => ({
                user_id: owner,
                client_id: String(a.id ?? ""),
                kind: String(a.kind ?? "task"),
                body: String(a.text ?? ""),
                meta: a.meta ? String(a.meta) : null,
              }))
            );
          }
          const gone = [...have].filter((id) => id && !keep.includes(id as string));
          if (gone.length) {
            await supabase
              .from("archive_entries")
              .delete()
              .eq("user_id", owner)
              .in("client_id", gone);
          }
          break;
        }

        case "checklists.set": {
          /* Groups carry the template rows; a tick is recorded against today
             so a daily routine comes back tomorrow. */
          const groups = (op.list ?? []) as { items?: Record<string, unknown>[] }[];
          const today = zonedISO();
          for (const g of groups) {
            for (const item of g.items ?? []) {
              const templateId = item.dbId as string | undefined;
              if (!templateId) continue;
              if (item.done) {
                await supabase
                  .from("checklist_ticks")
                  .upsert({ template_id: templateId, on_date: today });
              } else {
                await supabase
                  .from("checklist_ticks")
                  .delete()
                  .eq("template_id", templateId)
                  .eq("on_date", today);
              }
            }
          }
          break;
        }

        case "routine.create": {
          /* Owners arrive as a list from the team tab and as a single slug
             from a person's own checklist. */
          const owners = ownerIds(op);
          const owner = owners[0] ?? null;
          if (!owner) break;
          const rule = (op.rule ?? {}) as Record<string, unknown>;
          const freq = String(rule.freq ?? "weekly");

          /* Scope is now said outright rather than guessed from the lane: a
             household routine can be the practice's (someone cleans the
             clinic kitchen) and a marketing one can be private. The older
             path from a person's own checklist sends no `space` key at all,
             and for that one the lane is still the only signal there is. */
          const lane = typeof op.lane === "string" && op.lane ? op.lane : "personal";
          const space = "space" in op
            ? (typeof op.space === "string" ? uid(op.space) : null)
            : (lane === "personal" || lane === "household" ? owner : null);

          /* A routine is a template task plus the rule that schedules it.
             Templates never appear on a board — they are the thing the
             checklist repeats from. */
          const { data: tmpl, error } = await supabase
            .from("tasks")
            .insert({
              title: String(op.title ?? "").trim() || "Untitled routine",
              lane,
              priority: "p3",
              status: "todo",
              is_template: true,
              assignee_id: owner,
              owner_id: owner,
              space,
              order_index: 0,
            })
            .select("id")
            .single();
          if (error) throw error;

          await supabase.from("task_assignees").insert(
            owners.map((user_id) => ({ task_id: tmpl.id, user_id }))
          );
          await supabase.from("recurring_rules").insert({
            task_template_id: tmpl.id,
            frequency: freq,
            every_n: Number(rule.every) || 1,
            day_of_week: freq === "weekly" ? (rule.dow as number ?? null) : null,
            day_of_month: freq === "monthly" ? (rule.dom as number ?? null) : null,
            next_due_date: nextDue(freq, rule),
          });
          /* Keyed the way the bridge asked, so it can stamp the new id onto
             the row it is holding instead of creating it again next flush. */
          if (typeof op.tempKey === "string") created[op.tempKey] = tmpl.id;
          break;
        }

        case "routine.update": {
          const id = String(op.id ?? "");
          if (!id) break;

          const patch: Record<string, unknown> = {};
          if ("title" in op) patch.title = String(op.title ?? "").trim() || "Untitled routine";
          if ("lane" in op && op.lane) patch.lane = op.lane;
          /* Explicit, and settable back to null — moving a routine from
             someone's own space onto the team's is a thing people will do. */
          if ("space" in op) {
            patch.space = typeof op.space === "string" ? uid(op.space) : null;
          }
          if (Object.keys(patch).length) {
            await supabase.from("tasks").update(patch).eq("id", id);
          }

          if ("who" in op) {
            const owners = ownerIds(op);
            await supabase.from("task_assignees").delete().eq("task_id", id);
            if (owners.length) {
              await supabase.from("task_assignees")
                .insert(owners.map((user_id) => ({ task_id: id, user_id })));
              await supabase.from("tasks")
                .update({ assignee_id: owners[0], owner_id: owners[0] })
                .eq("id", id);
            }
          }

          if ("rule" in op) {
            const rule = (op.rule ?? {}) as Record<string, unknown>;
            const freq = String(rule.freq ?? "weekly");
            /* The rule row is addressed by its template rather than its own
               id, which the browser never sees. */
            await supabase.from("recurring_rules").update({
              frequency: freq,
              every_n: Number(rule.every) || 1,
              day_of_week: freq === "weekly" ? (rule.dow as number ?? null) : null,
              day_of_month: freq === "monthly" ? (rule.dom as number ?? null) : null,
              next_due_date: nextDue(freq, rule),
            }).eq("task_template_id", id);
          }
          break;
        }

        case "routine.delete": {
          const id = String(op.id ?? "");
          if (!id) break;
          /* The rule and the ticks hang off the template, so the template
             going is the whole deletion. */
          await supabase.from("recurring_rules").delete().eq("task_template_id", id);
          await supabase.from("checklist_ticks").delete().eq("template_id", id);
          await supabase.from("tasks").delete().eq("id", id);
          break;
        }

        case "kpi.set": {
          const series = (op.series ?? []) as (number | null)[];
          const value = series.length ? series[series.length - 1] : null;
          await supabase.from("kpi_entries").upsert({
            kpi_key: String(op.key),
            week_start: thisMonday(),
            value,
            updated_at: new Date().toISOString(),
          });
          break;
        }

        case "kpiNote.set": {
          await supabase.from("kpi_notes").upsert({
            kpi_key: String(op.key),
            note: String(op.note ?? ""),
            updated_at: new Date().toISOString(),
          });
          break;
        }
      }
    }
  } catch (err) {
    /* Report rather than throw: the bridge keeps the unsaved change and
       retries, and the page shows that the save did not land. */
    return { created, error: err instanceof Error ? err.message : String(err) };
  }

  revalidatePath("/");
  return { created };
}
