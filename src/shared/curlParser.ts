// ── Tokenizer ────────────────────────────────────────────────────────────────

/**
 * Tokenize a curl command string, handling quoted strings and escaped newlines.
 */
function tokenize(argStr: string): string[] {
  // Remove leading "curl" and collapse line continuations (backslash + newline)
  let s = argStr
    .replace(/^\s*curl\b\s*/i, "")
    .replace(/\\\n/g, " ")
    .replace(/\\\r\n/g, " ");

  const tokens: string[] = [];
  let i = 0;
  const len = s.length;

  while (i < len) {
    // Skip whitespace
    if (/\s/.test(s[i])) {
      i++;
      continue;
    }

    if (s[i] === "'") {
      // Single-quoted string
      const end = s.indexOf("'", i + 1);
      if (end === -1) {
        tokens.push(s.slice(i + 1));
        break;
      }
      tokens.push(s.slice(i + 1, end));
      i = end + 1;
    } else if (s[i] === '"') {
      // Double-quoted string (with escape support)
      let j = i + 1;
      let current = "";
      while (j < len) {
        if (s[j] === "\\" && j + 1 < len) {
          current += s[j + 1];
          j += 2;
        } else if (s[j] === '"') {
          tokens.push(current);
          i = j + 1;
          break;
        } else {
          current += s[j];
          j++;
        }
      }
      if (j >= len && s[j - 1] !== '"') {
        tokens.push(current);
        break;
      }
    } else {
      // Unquoted token
      let j = i;
      while (j < len && !/\s/.test(s[j])) {
        j++;
      }
      tokens.push(s.slice(i, j));
      i = j;
    }
  }

  return tokens;
}

// ── Flag expansion ───────────────────────────────────────────────────────────

/** Flags that expect a value argument. */
const VALUE_FLAGS = new Set("XHdbuowxm");

/** Single-char boolean flags. */
const BOOL_FLAGS = new Set("sLvifk");

/**
 * Expand merged short flags like `-XPOST` → `-X`, `POST` or
 * `-sL` → `-s`, `-L` before parsing.
 */
function expandMergedFlags(tokens: string[]): string[] {
  const expanded: string[] = [];
  for (const tok of tokens) {
    if (/^-[a-zA-Z][a-zA-Z0-9]/.test(tok) && !tok.startsWith("--")) {
      // Process characters after the leading '-'
      let j = 1;
      while (j < tok.length) {
        const ch = tok[j];
        if (VALUE_FLAGS.has(ch)) {
          // This flag takes a value: the rest of the token is the value
          expanded.push("-" + ch);
          const rest = tok.slice(j + 1);
          if (rest.length > 0) {
            expanded.push(rest);
          }
          break;
        } else if (BOOL_FLAGS.has(ch)) {
          expanded.push("-" + ch);
          j++;
        } else {
          // Unknown single-char flag with more chars: treat as value-taking
          expanded.push("-" + ch);
          const rest = tok.slice(j + 1);
          if (rest.length > 0) {
            expanded.push(rest);
          }
          break;
        }
      }
    } else {
      expanded.push(tok);
    }
  }
  return expanded;
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface CurlRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string | undefined;
}

// ── Parser ───────────────────────────────────────────────────────────────────

function parseCurlArgs(tokens: string[]): CurlRequest {
  let method = "GET";
  let url = "";
  const headers: Record<string, string> = {};
  let body: string | undefined;
  const positional: string[] = [];

  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];

    // -X / --request
    if (tok === "-X" || tok === "--request") {
      method = tokens[++i]?.toUpperCase() ?? method;
    }
    // -H / --header
    else if (tok === "-H" || tok === "--header") {
      const raw = tokens[++i];
      if (raw) {
        const colonIdx = raw.indexOf(":");
        if (colonIdx !== -1) {
          const key = raw.slice(0, colonIdx).trim();
          const value = raw.slice(colonIdx + 1).trim();
          headers[key] = value;
        }
      }
    }
    // -b / --cookie
    else if (tok === "-b" || tok === "--cookie") {
      const raw = tokens[++i];
      if (raw) {
        headers["Cookie"] = raw;
      }
    }
    // -d / --data / --data-raw / --data-binary (concatenate with &)
    else if (
      tok === "-d" ||
      tok === "--data" ||
      tok === "--data-raw" ||
      tok === "--data-binary"
    ) {
      const raw = tokens[++i];
      if (raw !== undefined) {
        body = body !== undefined ? body + "&" + raw : raw;
      }
      if (method === "GET") {
        method = "POST";
      }
    }
    // --data-urlencode (append to body as URL-encoded form)
    else if (tok === "--data-urlencode") {
      const raw = tokens[++i];
      if (raw) {
        const encoded = encodeURIComponent(raw);
        body = body !== undefined ? body + "&" + encoded : encoded;
      }
      if (method === "GET") {
        method = "POST";
      }
      if (!headers["Content-Type"]) {
        headers["Content-Type"] = "application/x-www-form-urlencoded";
      }
    }
    // --json
    else if (tok === "--json") {
      body = tokens[++i] ?? body;
      if (method === "GET") {
        method = "POST";
      }
      if (!headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
      }
    }
    // Common boolean flags: skip
    else if (
      tok === "-k" ||
      tok === "--insecure" ||
      tok === "-s" ||
      tok === "--silent" ||
      tok === "-v" ||
      tok === "--verbose" ||
      tok === "-L" ||
      tok === "--location" ||
      tok === "-i" ||
      tok === "--include" ||
      tok === "--compressed" ||
      tok === "-f" ||
      tok === "--fail" ||
      tok === "--globoff" ||
      tok === "-g" ||
      tok === "--no-buffer" ||
      tok === "-N" ||
      tok === "--no-keepalive" ||
      tok === "--raw" ||
      tok === "--unix-socket" ||
      tok === "--netrc-optional" ||
      tok === "--disable-epsv" ||
      tok === "--crlf" ||
      tok === "--haproxy-protocol" ||
      tok === "--http1.1" ||
      tok === "--http2" ||
      tok === "--http2-prior-knowledge" ||
      tok === "--http3" ||
      tok === "--tlsv1" ||
      tok === "--tlsv1.0" ||
      tok === "--tlsv1.1" ||
      tok === "--tlsv1.2" ||
      tok === "--tlsv1.3" ||
      tok === "--sslv2" ||
      tok === "--sslv3" ||
      tok === "--no-ssl" ||
      tok === "--retry-connrefused" ||
      tok === "-4" ||
      tok === "--ipv4" ||
      tok === "-6" ||
      tok === "--ipv6" ||
      tok === "--noproxy"
    ) {
      // no-op for these flags
    }
    // Flags that take an argument we don't need to capture
    else if (
      tok === "-u" ||
      tok === "--user" ||
      tok === "-o" ||
      tok === "--output" ||
      tok === "-w" ||
      tok === "--write-out" ||
      tok === "--connect-timeout" ||
      tok === "--max-time" ||
      tok === "-m" ||
      tok === "--retry" ||
      tok === "--retry-delay" ||
      tok === "--retry-max-time" ||
      tok === "--proxy" ||
      tok === "-x" ||
      tok === "-A" ||
      tok === "--user-agent" ||
      tok === "-e" ||
      tok === "--referer" ||
      tok === "-F" ||
      tok === "--form" ||
      tok === "--cacert" ||
      tok === "--cert" ||
      tok === "--key" ||
      tok === "--capath" ||
      tok === "--cert-type" ||
      tok === "--key-type" ||
      tok === "--ciphers" ||
      tok === "--resolve" ||
      tok === "--connect-to" ||
      tok === "--cookie-jar" ||
      tok === "-c" ||
      tok === "--interface" ||
      tok === "--dns-servers" ||
      tok === "--krb" ||
      tok === "--limit-rate" ||
      tok === "--local-port" ||
      tok === "-n" ||
      tok === "--netrc" ||
      tok === "--netrc-file" ||
      tok === "--pass" ||
      tok === "--proto" ||
      tok === "--proto-default" ||
      tok === "--proto-redir" ||
      tok === "--proxy-cacert" ||
      tok === "--proxy-cert" ||
      tok === "--proxy-cert-type" ||
      tok === "--proxy-ciphers" ||
      tok === "--proxy-crlfile" ||
      tok === "--proxy-key" ||
      tok === "--proxy-key-type" ||
      tok === "--proxy-pass" ||
      tok === "--proxy-pinnedpubkey" ||
      tok === "--proxy-service-name" ||
      tok === "--proxy-tls13-ciphers" ||
      tok === "--proxy-tlsauthtype" ||
      tok === "--proxy-tlspassword" ||
      tok === "--proxy-tlsuser" ||
      tok === "--proxy-user" ||
      tok === "-U" ||
      tok === "--pubkey" ||
      tok === "--random-file" ||
      tok === "-r" ||
      tok === "--range" ||
      tok === "--rate" ||
      tok === "--service-name" ||
      tok === "--socks4" ||
      tok === "--socks4a" ||
      tok === "--socks5" ||
      tok === "--socks5-hostname" ||
      tok === "--socks5-gssapi" ||
      tok === "--socks5-gssapi-nec" ||
      tok === "--socks5-gssapi-service" ||
      tok === "--speed-limit" ||
      tok === "-Y" ||
      tok === "--speed-time" ||
      tok === "-y" ||
      tok === "--ssl-revoke-best-effort" ||
      tok === "--stderr" ||
      tok === "--suppress-connect-headers" ||
      tok === "--tcp-fastopen" ||
      tok === "--tcp-nodelay" ||
      tok === "--tftp-blksize" ||
      tok === "--tftp-no-options" ||
      tok === "--time-cond" ||
      tok === "-z" ||
      tok === "--tls-max" ||
      tok === "--tls13-ciphers" ||
      tok === "--tlsauthtype" ||
      tok === "--tlspassword" ||
      tok === "--tlsuser" ||
      tok === "--trace" ||
      tok === "--trace-ascii" ||
      tok === "--trace-time" ||
      tok === "--url" ||
      tok === "--upload-file" ||
      tok === "-T" ||
      tok === "--delegation" ||
      tok === "--engine" ||
      tok === "--egd-file" ||
      tok === "--expect100-timeout" ||
      tok === "--happy-eyeballs-timeout-ms" ||
      tok === "--keepalive-time" ||
      tok === "--doh-url" ||
      tok === "--doh-cert-status" ||
      tok === "--doh-insecure"
    ) {
      i++; // skip the value
    }
    // Unknown flag
    else if (tok.startsWith("-")) {
      throw new Error(`Unknown cURL option: ${tok}`);
    }
    // Positional argument (likely the URL)
    else {
      positional.push(tok);
    }

    i++;
  }

  // Use the last positional arg as URL
  if (positional.length > 0) {
    url = positional[positional.length - 1];
  }

  return { method, url, headers, body };
}

export function parseCurl(curlText: string): CurlRequest {
  const rawTokens = tokenize(curlText);
  const expandedTokens = expandMergedFlags(rawTokens);
  return parseCurlArgs(expandedTokens);
}
