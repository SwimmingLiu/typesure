import { createReadStream, existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function fixtureHtml() {
  return `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>TypeSure Fixture</title>
      <style>
        body { font-family: ui-sans-serif, sans-serif; margin: 24px; }
        main { max-width: 720px; margin: 0 auto; }
        [data-testid="messages"] { border: 1px solid #ddd; min-height: 120px; padding: 12px; margin-bottom: 12px; }
        [data-testid="chat-input"] { border: 1px solid #888; border-radius: 8px; padding: 12px; min-height: 72px; }
        [contenteditable="true"] { min-height: 48px; outline: none; }
        .actions { margin-top: 12px; display: flex; gap: 8px; }
        .message { padding: 8px 10px; margin-top: 8px; background: #f4f6f8; border-radius: 8px; }
      </style>
    </head>
    <body data-typesure-account="fixture-user">
      <main>
        <h1>TypeSure Fixture</h1>
        <section data-testid="messages"></section>
        <section data-testid="chat-input">
          <div
            contenteditable="true"
            data-typesure-composer="primary"
            data-testid="composer"
            role="textbox"
          ></div>
        </section>
        <div class="actions">
          <button data-testid="send-button" type="button">Send</button>
        </div>
      </main>
      <script type="module" src="/browser-extension/test/fixtures/fixture-client.js"></script>
    </body>
  </html>`;
}

export async function startFixtureServer(rootDir) {
  const server = http.createServer(async (req, res) => {
    if (!req.url) {
      res.writeHead(404);
      res.end();
      return;
    }

    const url = new URL(req.url, "http://127.0.0.1");

    if (
      url.pathname.startsWith("/claude/") ||
      url.pathname.startsWith("/chatgpt/") ||
      url.pathname.startsWith("/gemini/") ||
      url.pathname.startsWith("/generic/")
    ) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(fixtureHtml());
      return;
    }

    const filePath = path.join(rootDir, url.pathname);
    if (!filePath.startsWith(rootDir) || !existsSync(filePath)) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }

    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }

    const ext = path.extname(filePath);
    res.writeHead(200, {
      "content-type": MIME_TYPES[ext] ?? "application/octet-stream"
    });
    createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  return {
    origin: `http://127.0.0.1:${address.port}`,
    async close() {
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve()))
      );
    }
  };
}
