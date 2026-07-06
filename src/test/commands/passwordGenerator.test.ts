import * as assert from "node:assert";
import {
  buildPool,
  generatePassword
} from "../../shared/passwordGenerator";

describe("passwordGenerator", () => {
  describe("buildPool", () => {
    it("joins selected character sets", () => {
      const pool = buildPool(["lower", "digits"]);
      assert.strictEqual(pool, "abcdefghijklmnopqrstuvwxyz0123456789");
    });

    it("returns all sets when every key is selected", () => {
      const pool = buildPool(["lower", "upper", "digits", "special"]);
      assert.ok(pool.includes("a"));
      assert.ok(pool.includes("A"));
      assert.ok(pool.includes("0"));
      assert.ok(pool.includes("!"));
    });
  });

  describe("generatePassword", () => {
    it("generates a password of the requested length", () => {
      const password = generatePassword(16, buildPool(["lower", "upper", "digits", "special"]));
      assert.strictEqual(password.length, 16);
    });

    it("only uses characters from the provided pool", () => {
      const pool = buildPool(["digits"]);
      const password = generatePassword(32, pool);
      assert.ok(/^[0-9]+$/.test(password));
    });

    it("only uses lowercase when requested", () => {
      const pool = buildPool(["lower"]);
      const password = generatePassword(20, pool);
      assert.ok(/^[a-z]+$/.test(password));
    });

    it("throws when length is zero", () => {
      assert.throws(() => generatePassword(0, buildPool(["lower"])), /greater than 0/);
    });

    it("throws when pool is empty", () => {
      assert.throws(() => generatePassword(8, ""), /At least one character set/);
    });
  });
});
