import { createFileRoute } from "@tanstack/react-router";

// The product feed ChatGPT fetches (Business Hub > Products). Same items and prices as /feed.xml, as CSV.
// The options are cast because the local preview harness has no TanStack Start server types.
export const Route = createFileRoute("/chatgpt-feed.csv")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { buildChatGptFeed } = await import("@/components/solodoor/content/merchant-feed");
          return new Response(await buildChatGptFeed(), {
            headers: { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "public, max-age=600", "X-Robots-Tag": "noindex" },
          });
        } catch {
          return new Response("The feed is not available right now.", { status: 503, headers: { "Retry-After": "300" } });
        }
      },
    },
  },
} as never);
