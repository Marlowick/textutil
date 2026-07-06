import * as assert from "node:assert";
import { buildPlantUmlJsonSource } from "../../shared/plantUmlJson";

describe("buildPlantUmlJsonSource", () => {
  it("wraps a JSON object with PlantUML start/end tags", () => {
    const source = buildPlantUmlJsonSource({ name: "Alice", age: 30 });
    assert.ok(source.startsWith("@startjson\n"));
    assert.ok(source.endsWith("\n@endjson\n"));
    assert.ok(source.includes('"name": "Alice"'));
    assert.ok(source.includes('"age": 30'));
  });

  it("wraps a JSON array with PlantUML start/end tags", () => {
    const source = buildPlantUmlJsonSource([1, 2, 3]);
    assert.ok(source.startsWith("@startjson\n"));
    assert.ok(source.endsWith("\n@endjson\n"));
    assert.ok(source.includes("1"));
    assert.ok(source.includes("2"));
    assert.ok(source.includes("3"));
  });

  it("produces pretty-printed JSON", () => {
    const source = buildPlantUmlJsonSource({ a: 1 });
    assert.ok(source.includes("{\n  \"a\": 1\n}"));
  });
});
