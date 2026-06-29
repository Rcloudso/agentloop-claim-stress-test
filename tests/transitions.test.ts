import { describe, expect, it } from "vitest";
import { assertTransition, nextAutomaticState } from "../src/loop/transitions.js";

describe("state transitions", () => {
  it("allows the MVP state path", () => {
    expect(() => assertTransition("intake", "lens_selected")).not.toThrow();
    expect(() => assertTransition("lens_selected", "clarifying")).not.toThrow();
    expect(() => assertTransition("clarifying", "clarified")).not.toThrow();
    expect(() => assertTransition("clarified", "argument_mapped")).not.toThrow();
    expect(() => assertTransition("argument_mapped", "attacked")).not.toThrow();
    expect(() => assertTransition("attacked", "patched")).not.toThrow();
    expect(() => assertTransition("patched", "judged")).not.toThrow();
  });

  it("rejects illegal jumps", () => {
    expect(() => assertTransition("intake", "attacked")).toThrow("Invalid state transition");
    expect(() => assertTransition("judged", "patched")).toThrow("Invalid state transition");
  });

  it("knows only automatic post-clarification states", () => {
    expect(nextAutomaticState("clarified")).toBe("argument_mapped");
    expect(nextAutomaticState("argument_mapped")).toBe("attacked");
    expect(nextAutomaticState("attacked")).toBe("patched");
    expect(nextAutomaticState("patched")).toBe("judged");
    expect(nextAutomaticState("clarifying")).toBeNull();
  });
});
