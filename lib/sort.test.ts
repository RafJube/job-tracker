import { describe, expect, it } from "vitest";
import { nextSortDir, parseSort } from "@/lib/sort";

const KEYS = ["name", "created", "updated"] as const;
const DEFAULT = { key: "created", dir: "desc" } as const;

describe("parseSort", () => {
  it("uses the default when there is no sort in the URL", () => {
    expect(parseSort({}, KEYS, DEFAULT)).toEqual({ key: "created", dir: "desc" });
  });

  it("uses the default for an unknown sort", () => {
    expect(parseSort({ sort: "salary", dir: "asc" }, KEYS, DEFAULT)).toEqual(DEFAULT);
  });

  it("reads a valid sort and direction", () => {
    expect(parseSort({ sort: "name", dir: "desc" }, KEYS, DEFAULT)).toEqual({
      key: "name",
      dir: "desc",
    });
  });

  it("is ascending when the direction is missing or invalid", () => {
    expect(parseSort({ sort: "name" }, KEYS, DEFAULT).dir).toBe("asc");
    expect(parseSort({ sort: "name", dir: "up" }, KEYS, DEFAULT).dir).toBe("asc");
  });
});

describe("nextSortDir", () => {
  it("sorts ascending on the first click of an inactive sort", () => {
    expect(nextSortDir(false, "asc")).toBe("asc");
    expect(nextSortDir(false, "desc")).toBe("asc");
  });

  it("flips the direction when the sort is already active", () => {
    expect(nextSortDir(true, "asc")).toBe("desc");
    expect(nextSortDir(true, "desc")).toBe("asc");
  });
});
