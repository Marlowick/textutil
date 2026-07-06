import * as assert from "node:assert";
import { scanRegex } from "../../regex/scanner";

describe("scanRegex", () => {
  it("counts simple matches", async () => {
    const result = await scanRegex("abc 123 def 456", "\\d+");
    assert.strictEqual(result.uniqueCount, 2);
    assert.strictEqual(result.totalMatches, 2);
    assert.deepStrictEqual(result.byCount, [
      { value: "123", count: 1 },
      { value: "456", count: 1 }
    ]);
  });

  it("aggregates repeated matches", async () => {
    const result = await scanRegex("foo bar foo baz foo", "foo");
    assert.strictEqual(result.uniqueCount, 1);
    assert.strictEqual(result.totalMatches, 3);
    assert.deepStrictEqual(result.byCount, [{ value: "foo", count: 3 }]);
  });

  it("does not hang on zero-width matches", async () => {
    const start = Date.now();
    const result = await scanRegex("abc", "\\b");
    const elapsed = Date.now() - start;
    assert.ok(elapsed < 1000, "zero-width match should not hang");
    assert.ok(Number.isFinite(result.totalMatches));
  });

  it("throws on invalid regular expression", async () => {
    await assert.rejects(
      async () => scanRegex("abc", "["),
      /Invalid regular expression/
    );
  });

  it("honours custom flags", async () => {
    const result = await scanRegex("foo", "FOO", "iu");
    assert.strictEqual(result.uniqueCount, 1);
    assert.strictEqual(result.totalMatches, 1);
  });

  it("adds global flag when missing", async () => {
    const result = await scanRegex("foo foo", "foo", "u");
    assert.strictEqual(result.totalMatches, 2);
  });

  it("times out on catastrophic backtracking", async function () {
    this.timeout(10000);
    const start = Date.now();
    await assert.rejects(
      async () =>
        scanRegex(
          "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!",
          "(a+)+$"
        ),
      /timed out/
    );
    const elapsed = Date.now() - start;
    assert.ok(elapsed < 7000, "should interrupt before worker timeout + margin");
  });
});
