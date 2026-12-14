import { createFileRoute } from "@tanstack/react-router";

// Grow's payment reports arrive here on their way to morning (see src/lib/grow-relay.server.ts).
// Server only, like submit-lead. A GET answers 200 so the address can be checked from a browser.
export const Route = createFileRoute("/api/public/grow-relay")({
  server: {
    handlers: {
      GET: async () => new Response("OK", { status: 200, headers: { "Content-Type": "text/plain", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } }),
      POST: async ({ request }: { request: Request }) => {
        const { handleGrowReport } = await import("@/lib/grow-relay.server");
        return handleGrowReport(request);
      },
    },
  },
} as never);
