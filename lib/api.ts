import "server-only";

export const fail = (status: number, error: string, extra = {}) =>
  Response.json({ error, ...extra }, { status });

export const TOO_MANY = "Too many attempts. Please wait 10 minutes and try again.";

/** Wraps a route: safe JSON parsing, and a clear message when something breaks. */
export function route<C = unknown>(
  handler: (body: Record<string, unknown>, request: Request, context: C) => Promise<Response>,
) {
  return async (request: Request, context: C) => {
    try {
      const json = request.method === "GET" ? {} : await request.json().catch(() => null);
      if (!json || typeof json !== "object") return fail(400, "Invalid request.");
      return await handler(json as Record<string, unknown>, request, context);
    } catch (error) {
      console.error(error);
      return fail(500, "Something went wrong. Please try again.");
    }
  };
}
