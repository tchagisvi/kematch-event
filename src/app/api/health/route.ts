export async function GET() {
  return Response.json({ status: "ok", service: "kematch-event", version: "0.10.0" });
}
