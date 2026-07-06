import * as assert from "node:assert";
import {
  parseUrlToJson,
  buildUrlFromJson
} from "../../commands/urlUtils";

describe("parseUrlToJson", () => {
  it("extracts URL parts", () => {
    const parts = parseUrlToJson("https://example.com/path?a=1&b=2#section");
    assert.strictEqual(parts.protocol, "https:");
    assert.strictEqual(parts.hostname, "example.com");
    assert.strictEqual(parts.port, "");
    assert.strictEqual(parts.pathname, "/path");
    assert.deepStrictEqual(parts.params, { a: "1", b: "2" });
    assert.strictEqual(parts.hash, "#section");
  });

  it("extracts non-default port", () => {
    const parts = parseUrlToJson("http://example.com:8080/path");
    assert.strictEqual(parts.port, "8080");
  });
});

describe("buildUrlFromJson", () => {
  it("rebuilds a URL from parts", () => {
    const url = buildUrlFromJson({
      protocol: "https:",
      hostname: "example.com",
      port: "",
      pathname: "/path",
      params: { a: "1", b: "2" },
      hash: "section"
    });
    assert.strictEqual(url, "https://example.com/path?a=1&b=2#section");
  });

  it("includes port when present", () => {
    const url = buildUrlFromJson({
      protocol: "http:",
      hostname: "example.com",
      port: "8080",
      pathname: "/path",
      params: {},
      hash: ""
    });
    assert.strictEqual(url, "http://example.com:8080/path");
  });

  it("omits query string when params are empty", () => {
    const url = buildUrlFromJson({
      protocol: "https:",
      hostname: "example.com",
      port: "",
      pathname: "/",
      params: {},
      hash: ""
    });
    assert.strictEqual(url, "https://example.com/");
  });

  it("handles hash with leading #", () => {
    const url = buildUrlFromJson({
      protocol: "https:",
      hostname: "example.com",
      port: "",
      pathname: "/",
      params: {},
      hash: "#top"
    });
    assert.strictEqual(url, "https://example.com/#top");
  });
});
