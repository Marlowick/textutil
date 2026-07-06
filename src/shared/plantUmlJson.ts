export function buildPlantUmlJsonSource(value: unknown): string {
  const json = JSON.stringify(value, null, 2);
  return `@startjson\n${json}\n@endjson\n`;
}
