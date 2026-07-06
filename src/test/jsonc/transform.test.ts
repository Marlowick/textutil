import * as assert from "node:assert";
import {
  formatJsoncText,
  minifyJsoncText,
  parseJsoncText
} from "../../jsonc/transform";

describe("parseJsoncText", () => {
  it("parses valid JSONC with comments", () => {
    const result = parseJsoncText('{"a": 1 /* comment */, "b": 2}');
    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.deepStrictEqual(result.value, { a: 1, b: 2 });
    }
  });

  it("returns errors for invalid JSONC", () => {
    const result = parseJsoncText('{"a": }');
    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.length > 0);
    }
  });
});

describe("formatJsoncText", () => {
  it("pretty-prints compact JSONC", () => {
    const result = formatJsoncText('{"a":1,"b":2}', {
      tabSize: 2,
      insertSpaces: true,
      eol: "\n"
    });
    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.ok(result.text.includes('"a": 1'));
      assert.ok(result.text.includes("\n"));
    }
  });

  it("preserves comments", () => {
    const result = formatJsoncText('{"a":1 /* keep me */}', {
      tabSize: 2,
      insertSpaces: true,
      eol: "\n"
    });
    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.ok(result.text.includes("/* keep me */"));
    }
  });
});

describe("minifyJsoncText", () => {
  it("compacts formatted JSONC", () => {
    const result = minifyJsoncText('{\n  "a": 1,\n  "b": 2\n}', { eol: "\n" });
    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.strictEqual(result.text, '{"a":1,"b":2}');
    }
  });

  it("preserves line comments", () => {
    const result = minifyJsoncText(
      '{\n  // keep\n  "a": 1\n}',
      { eol: "\n" }
    );
    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.ok(result.text.includes("// keep"));
    }
  });

  it("preserves block comments", () => {
    const result = minifyJsoncText(
      '{\n  /* keep */\n  "a": 1\n}',
      { eol: "\n" }
    );
    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.ok(result.text.includes("/* keep */"));
    }
  });

  it("handles nested structures", () => {
    const result = minifyJsoncText(
      '{\n  "arr": [\n    {\n      "x": 1\n    }\n  ]\n}',
      { eol: "\n" }
    );
    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.strictEqual(result.text, '{"arr":[{"x":1}]}');
    }
  });

  it("returns errors for invalid JSONC", () => {
    const result = minifyJsoncText('{"a": }', { eol: "\n" });
    assert.strictEqual(result.ok, false);
  });
});
