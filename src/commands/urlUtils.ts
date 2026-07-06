export interface UrlParts {
  protocol: string;
  hostname: string;
  port: string;
  pathname: string;
  params: Record<string, string>;
  hash: string;
}

export function parseUrlToJson(urlStr: string): UrlParts {
  const url = new URL(urlStr);

  const params: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    params[key] = value;
  });

  return {
    protocol: url.protocol,
    hostname: url.hostname,
    port: url.port || "",
    pathname: url.pathname,
    params,
    hash: url.hash
  };
}

export function buildUrlFromJson(data: UrlParts): string {
  let base = `${data.protocol}//${data.hostname}`;
  if (data.port) {
    base += `:${data.port}`;
  }
  base += data.pathname || "/";

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(data.params)) {
    if (value !== "") {
      searchParams.append(key, value);
    }
  }
  const queryString = searchParams.toString();
  if (queryString) {
    base += "?" + queryString;
  }

  if (data.hash) {
    base += data.hash.startsWith("#") ? data.hash : "#" + data.hash;
  }

  return base;
}
