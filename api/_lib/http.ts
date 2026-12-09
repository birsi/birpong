/** A JSON response that browsers and the CDN never cache: the leaderboard changes after every match. */
export const json = (body: unknown, status = 200): Response =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The request body as JSON, or null if it is missing, too big or not JSON. */
export async function readJson(request: Request, maxBytes = 2048): Promise<unknown> {
  const text = await request.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
