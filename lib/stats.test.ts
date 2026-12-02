import { describe, expect, it } from "vitest";
import { computeStats, type StatsApplication, type StatsTask } from "@/lib/stats";

// Wednesday 2 December 2026 → the current week starts on Monday 30 November.
const TODAY = "2026-12-02";

function app(status: StatsApplication["status"], application_date: string | null = null) {
  return { status, application_date };
}

function task(id: string, due_date: string | null, done = false): StatsTask {
  return { id, application_id: "a1", title: `Task ${id}`, due_date, done, company: "Acme" };
}

describe("computeStats — applications", () => {
  it("returns zeros and no response rate when there is nothing", () => {
    const stats = computeStats([], [], TODAY);
    expect(stats.total).toBe(0);
    expect(stats.active).toBe(0);
    expect(stats.offers).toBe(0);
    expect(stats.responseRate).toBeNull();
    expect(stats.weeks).toHaveLength(12);
    expect(stats.weeks.every((w) => w.count === 0)).toBe(true);
  });

  it("counts by status, active applications and offers", () => {
    const stats = computeStats(
      [app("applied"), app("applied"), app("interviewing"), app("offered"), app("rejected"), app("withdrawn")],
      [],
      TODAY,
    );
    expect(stats.total).toBe(6);
    expect(stats.active).toBe(3); // applied + interviewing
    expect(stats.offers).toBe(1);
    expect(stats.byStatus).toEqual([
      { status: "applied", count: 2 },
      { status: "interviewing", count: 1 },
      { status: "offered", count: 1 },
      { status: "rejected", count: 1 },
      { status: "withdrawn", count: 1 },
    ]);
  });

  it("computes the response rate without withdrawn applications", () => {
    // Answered: interviewing + offered + rejected = 3, out of 6 - 1 withdrawn = 5.
    const stats = computeStats(
      [app("applied"), app("applied"), app("interviewing"), app("offered"), app("rejected"), app("withdrawn")],
      [],
      TODAY,
    );
    expect(stats.responseRate).toBeCloseTo(3 / 5);
  });

  it("has no response rate when every application is withdrawn", () => {
    expect(computeStats([app("withdrawn")], [], TODAY).responseRate).toBeNull();
  });
});

describe("computeStats — applications per week", () => {
  it("builds 12 weeks starting on Monday, the last one being the current week", () => {
    const { weeks } = computeStats([], [], TODAY);
    expect(weeks.at(-1)?.start).toBe("2026-11-30");
    expect(weeks[0].start).toBe("2026-09-14"); // 11 weeks earlier
  });

  it("puts each application in the week of its date", () => {
    const { weeks } = computeStats(
      [
        app("applied", "2026-11-30"), // Monday of the current week
        app("applied", "2026-12-06"), // Sunday of the current week
        app("applied", "2026-11-29"), // Sunday of the previous week
      ],
      [],
      TODAY,
    );
    expect(weeks.at(-1)?.count).toBe(2);
    expect(weeks.at(-2)?.count).toBe(1);
  });

  it("ignores applications older than 12 weeks and counts undated ones apart", () => {
    const stats = computeStats(
      [app("applied", "2026-01-15"), app("applied", null), app("applied", null)],
      [],
      TODAY,
    );
    expect(stats.weeks.reduce((sum, w) => sum + w.count, 0)).toBe(0);
    expect(stats.undated).toBe(2);
  });
});

describe("computeStats — tasks", () => {
  it("separates overdue tasks from tasks due within 7 days", () => {
    const stats = computeStats(
      [],
      [
        task("late", "2026-12-01"), // yesterday → overdue
        task("today", "2026-12-02"), // today → upcoming
        task("in6days", "2026-12-08"), // within 7 days → upcoming
        task("in7days", "2026-12-09"), // 7 days later → outside the window
        task("nodate", null), // no due date → neither
      ],
      TODAY,
    );
    expect(stats.overdue.map((t) => t.id)).toEqual(["late"]);
    expect(stats.upcoming.map((t) => t.id)).toEqual(["today", "in6days"]);
  });

  it("ignores done tasks", () => {
    const stats = computeStats([], [task("late", "2026-12-01", true), task("soon", "2026-12-03", true)], TODAY);
    expect(stats.overdueCount).toBe(0);
    expect(stats.upcomingCount).toBe(0);
  });

  it("sorts by due date and keeps at most 5 in each list, with the full count", () => {
    const tasks = ["2026-11-25", "2026-11-20", "2026-11-28", "2026-11-21", "2026-11-22", "2026-11-23"].map(
      (date, i) => task(String(i), date),
    );
    const stats = computeStats([], tasks, TODAY);
    expect(stats.overdueCount).toBe(6);
    expect(stats.overdue).toHaveLength(5);
    expect(stats.overdue.map((t) => t.due_date)).toEqual([
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
      "2026-11-23",
      "2026-11-25",
    ]);
  });
});
