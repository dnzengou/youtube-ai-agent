export const dynamic = "force-static";

export function GET() {
  return Response.json({
    openapi: "3.1.0",
    info: {
      title: "Veriscope API",
      version: "0.1.0",
      description:
        "Signed, cite-able video data from YouTube. Every response carries content_hash; paid plans add Ed25519 signatures.",
      contact: { email: "hello@desiredsolutions.me" },
    },
    servers: [{ url: "https://veriscope.ai" }],
    paths: {
      "/api/v1/ingest": {
        post: {
          summary: "Ingest a YouTube URL. Async by default; poll /api/v1/job/{id}.",
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["url"],
                  properties: {
                    url: { type: "string", format: "uri" },
                    audio_url: {
                      type: "string",
                      format: "uri",
                      description: "Optional public audio URL used for Whisper fallback when the video has no captions.",
                    },
                    sync: {
                      type: "boolean",
                      description: "If true, block until the VideoDoc is ready. Default false (async + poll).",
                    },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "VideoDoc (only when sync=true)" },
            "202": { description: "Job accepted — poll poll_url until state=done" },
          },
        },
      },
      "/api/v1/job/{id}": {
        get: {
          summary: "Fetch an ingest job's current state.",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: { "200": { description: "Job" }, "404": { description: "Not found" } },
        },
      },
      "/api/v1/video/{id}": {
        get: {
          summary: "Fetch a signed VideoDoc.",
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "VideoDoc" } },
        },
      },
      "/api/v1/search": {
        get: {
          summary: "Semantic search across ingested videos.",
          parameters: [{ name: "q", in: "query", required: true, schema: { type: "string" } }],
          responses: { "200": { description: "VideoDoc[]" } },
        },
      },
    },
  });
}
