import * as assert from "node:assert";
import { normalizeConfiguredJqCommands } from "../../jq/jqCommands";

describe("normalizeConfiguredJqCommands", () => {
  it("returns valid configured commands as directives", () => {
    const commands = [
      { name: "Keys", expression: "keys" },
      { name: "Values", expression: ".[]" }
    ];
    const directives = normalizeConfiguredJqCommands(commands);
    assert.strictEqual(directives.length, 2);
    assert.strictEqual(directives[0].name, "Keys");
    assert.strictEqual(directives[0].expression, "keys");
    assert.strictEqual(directives[1].name, "Values");
    assert.strictEqual(directives[1].expression, ".[]");
  });

  it("preserves the order from settings", () => {
    const commands = [
      { name: "First", expression: ".a" },
      { name: "Second", expression: ".b" },
      { name: "Third", expression: ".c" }
    ];
    const directives = normalizeConfiguredJqCommands(commands);
    assert.deepStrictEqual(
      directives.map(d => d.name),
      ["First", "Second", "Third"]
    );
  });

  it("skips entries with missing or empty name or expression", () => {
    const commands = [
      { name: "", expression: ".a" },
      { name: "Valid", expression: ".b" },
      { name: "Missing expression" },
      { expression: ".c" },
      { name: "Empty expression", expression: "" },
      {}
    ];
    const directives = normalizeConfiguredJqCommands(commands);
    assert.strictEqual(directives.length, 1);
    assert.strictEqual(directives[0].name, "Valid");
    assert.strictEqual(directives[0].expression, ".b");
  });

  it("returns an empty array when input is empty", () => {
    const directives = normalizeConfiguredJqCommands([]);
    assert.strictEqual(directives.length, 0);
  });
});
