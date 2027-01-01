/** Browser helper: sends JSON and always resolves to a result with a readable error. */
export async function send(url: string, body: unknown, method = "POST") {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok && !data.error) data.error = "Something went wrong. Please try again.";
    return data;
  } catch {
    return { error: "No connection. Check your internet and try again." };
  }
}
