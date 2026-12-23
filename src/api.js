export async function request(path = "", method = "GET", body) {
  if (import.meta.env.MODE === "pages") {
    const { browserRequest } = await import("./pages.js");
    return browserRequest(path, method, body);
  }
  const response = await fetch("/api/items" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || "Request failed.");
  return data;
}
