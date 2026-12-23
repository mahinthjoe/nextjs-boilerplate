// Treat browser reports as untrusted. Never log full URLs, referrers or script samples.
export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/csp-report") {
    return new Response(null, { status: 415 });
  }

  const reader = request.body?.getReader();
  if (!reader) return new Response(null, { status: 400 });

  const buffer = new Uint8Array(16384);
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (size + value.length > buffer.length) {
      await reader.cancel();
      return new Response(null, { status: 413 });
    }
    buffer.set(value, size);
    size += value.length;
  }

  try {
    const report = JSON.parse(new TextDecoder().decode(buffer.subarray(0, size)))?.["csp-report"];
    const directive = report?.["effective-directive"];
    if (typeof directive !== "string" || !/^[a-z-]{1,48}$/.test(directive)) {
      return new Response(null, { status: 400 });
    }
    const blocked = report["blocked-uri"];
    const protocol = typeof blocked === "string" ? blocked.split(":", 1)[0] : "";
    const source = ["inline", "eval", "https", "http", "wss", "data", "blob"].includes(protocol)
      ? protocol : "other";
    console.warn("CSP report", { directive, source });
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 400 });
  }
}
