// Health checks must not depend on the landing page or a signed-in session.
export function GET() {
  return new Response("ok", { headers: { "Cache-Control": "no-store" } });
}
