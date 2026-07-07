import * as assert from "node:assert";
import { parseCurl } from "../../shared/curlParser";

describe("parseCurl", () => {
  it("parses a simple GET request", () => {
    const req = parseCurl("curl https://example.com");
    assert.strictEqual(req.method, "GET");
    assert.strictEqual(req.url, "https://example.com");
    assert.strictEqual(req.body, undefined);
    assert.deepStrictEqual(req.headers, {});
  });

  it("parses without leading 'curl'", () => {
    const req = parseCurl("https://example.com");
    assert.strictEqual(req.method, "GET");
    assert.strictEqual(req.url, "https://example.com");
  });

  it("parses -X POST", () => {
    const req = parseCurl("curl -X POST https://example.com");
    assert.strictEqual(req.method, "POST");
    assert.strictEqual(req.url, "https://example.com");
  });

  it("parses --request PUT", () => {
    const req = parseCurl("curl --request PUT https://example.com");
    assert.strictEqual(req.method, "PUT");
  });

  it("parses -H headers", () => {
    const req = parseCurl(
      'curl -H "Content-Type: application/json" -H "Authorization: Bearer token123" https://example.com'
    );
    assert.strictEqual(req.headers["Content-Type"], "application/json");
    assert.strictEqual(req.headers["Authorization"], "Bearer token123");
  });

  it("parses --header", () => {
    const req = parseCurl(
      'curl --header "Accept: text/html" https://example.com'
    );
    assert.strictEqual(req.headers["Accept"], "text/html");
  });

  it("parses -d body and auto-sets POST", () => {
    const req = parseCurl('curl -d \'{"key":"value"}\' https://example.com');
    assert.strictEqual(req.method, "POST");
    assert.strictEqual(req.body, '{"key":"value"}');
  });

  it("respects explicit method with -d", () => {
    const req = parseCurl(
      'curl -X PUT -d \'{"key":"value"}\' https://example.com'
    );
    assert.strictEqual(req.method, "PUT");
    assert.strictEqual(req.body, '{"key":"value"}');
  });

  it("parses --data-raw", () => {
    const req = parseCurl(
      'curl --data-raw "raw body" https://example.com'
    );
    assert.strictEqual(req.body, "raw body");
  });

  it("parses multi-line curl with backslash continuations", () => {
    const cmd = `curl -X POST \\
  https://example.com/api \\
  -H "Content-Type: application/json" \\
  -d '{"name":"test"}'`;
    const req = parseCurl(cmd);
    assert.strictEqual(req.method, "POST");
    assert.strictEqual(req.url, "https://example.com/api");
    assert.strictEqual(req.headers["Content-Type"], "application/json");
    assert.strictEqual(req.body, '{"name":"test"}');
  });

  it("skips common boolean flags", () => {
    const req = parseCurl("curl -s -k -L -v --compressed https://example.com");
    assert.strictEqual(req.method, "GET");
    assert.strictEqual(req.url, "https://example.com");
  });

  it("uses the last positional arg as URL", () => {
    const req = parseCurl("curl first second last");
    assert.strictEqual(req.url, "last");
  });

  it("parses -b cookies", () => {
    const req = parseCurl(
      'curl -b "token=abc123; session=xyz" https://example.com'
    );
    assert.strictEqual(req.headers["Cookie"], "token=abc123; session=xyz");
  });

  it("parses --cookie", () => {
    const req = parseCurl(
      'curl --cookie "session=abc" https://example.com'
    );
    assert.strictEqual(req.headers["Cookie"], "session=abc");
  });

  it("parses merged short flag -XPOST", () => {
    const req = parseCurl("curl -XPOST https://example.com");
    assert.strictEqual(req.method, "POST");
    assert.strictEqual(req.url, "https://example.com");
  });

  it("parses merged boolean flags -sL", () => {
    const req = parseCurl("curl -sL https://example.com");
    assert.strictEqual(req.method, "GET");
    assert.strictEqual(req.url, "https://example.com");
  });

  it("parses --data-urlencode", () => {
    const req = parseCurl(
      'curl --data-urlencode "name=John Doe" https://example.com'
    );
    assert.strictEqual(req.method, "POST");
    assert.strictEqual(req.body, "name%3DJohn%20Doe");
    assert.strictEqual(req.headers["Content-Type"], "application/x-www-form-urlencoded");
  });

  it("concatenates multiple -d flags with &", () => {
    const req = parseCurl(
      'curl -d "a=1" -d "b=2" https://example.com'
    );
    assert.strictEqual(req.method, "POST");
    assert.strictEqual(req.body, "a=1&b=2");
  });

  it("parses --json", () => {
    const req = parseCurl(
      'curl --json \'{"key":"value"}\' https://example.com'
    );
    assert.strictEqual(req.method, "POST");
    assert.strictEqual(req.body, '{"key":"value"}');
    assert.strictEqual(req.headers["Content-Type"], "application/json");
  });

  it("throws on unknown short flag", () => {
    assert.throws(
      () => parseCurl("curl -Z https://example.com"),
      /Unknown cURL option: -Z/
    );
  });

  it("throws on unknown long flag", () => {
    assert.throws(
      () => parseCurl("curl --foo bar https://example.com"),
      /Unknown cURL option: --foo/
    );
  });

  it("handles empty input gracefully", () => {
    const req = parseCurl("   ");
    assert.strictEqual(req.method, "GET");
    assert.strictEqual(req.url, "");
  });
});
