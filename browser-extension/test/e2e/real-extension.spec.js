import { mkdtemp, rm } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";

import { chromium, expect, test } from "@playwright/test";

const ROOT_DIR = path.resolve(process.cwd());
const EXTENSION_DIR = path.join(ROOT_DIR, "browser-extension", "dist");

function pageShell(body) {
  return `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>TypeSure Real Extension Fixture</title>
      <style>
        body { font-family: ui-sans-serif, sans-serif; margin: 24px; }
        [data-testid="chat-input"] {
          border: 1px solid #888;
          border-radius: 8px;
          min-height: 72px;
          padding: 12px;
        }
        [contenteditable="true"],
        textarea {
          min-height: 48px;
          outline: none;
          width: 100%;
        }
        iframe {
          border: 1px solid #ccc;
          height: 260px;
          width: 100%;
        }
      </style>
    </head>
    <body>${body}</body>
  </html>`;
}

function createEdgeCaseServer() {
  const plainComposer =
    '<section data-testid="chat-input"><div contenteditable="true" data-testid="composer" role="textbox"></div></section><button data-testid="send-button" type="button">Send</button>';
  const shadowBody = `${'<shadow-composer></shadow-composer>'}
    <script>
      class ShadowComposer extends HTMLElement {
        connectedCallback() {
          const root = this.attachShadow({ mode: "open" });
          root.innerHTML = ${JSON.stringify(plainComposer)};
        }
      }
      customElements.define("shadow-composer", ShadowComposer);
    </script>`;
  const iframeBody = '<iframe src="/frame"></iframe>';
  const frameBody = plainComposer;

  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const htmlByPath = {
      "/plain": pageShell(plainComposer),
      "/shadow": pageShell(shadowBody),
      "/iframe": pageShell(iframeBody),
      "/frame": pageShell(frameBody)
    };
    const html = htmlByPath[url.pathname];

    if (!html) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }

    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(html);
  });

  return {
    async start() {
      await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
      const address = server.address();
      return `http://127.0.0.1:${address.port}`;
    },
    async close() {
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve()))
      );
    }
  };
}

async function launchRealExtensionFixture() {
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), "typesure-real-extension-"));
  const server = createEdgeCaseServer();
  const origin = await server.start();
  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [
      `--disable-extensions-except=${EXTENSION_DIR}`,
      `--load-extension=${EXTENSION_DIR}`
    ]
  });

  await context.waitForEvent("serviceworker", { timeout: 10_000 }).catch(() => {});

  return {
    context,
    origin,
    async close() {
      await context.close();
      await server.close();
      await rm(userDataDir, { recursive: true, force: true });
    }
  };
}

test("real extension restores drafts in an iframe composer", async () => {
  const fixture = await launchRealExtensionFixture();

  try {
    const page = await fixture.context.newPage();
    await page.goto(`${fixture.origin}/iframe`);

    const frame = page.frame({ url: /\/frame$/ });
    await frame.locator("[data-testid='composer']").click();
    await page.keyboard.type("iframe draft");
    await frame.evaluate(() => {
      const composer = document.querySelector("[data-testid='composer']");
      composer.dispatchEvent(
        new InputEvent("beforeinput", {
          bubbles: true,
          inputType: "deleteContentBackward"
        })
      );
      composer.textContent = "";
      composer.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          inputType: "deleteContentBackward"
        })
      );
    });

    await expect(frame.locator("[data-typesure-restore-bar]")).toBeVisible();
  } finally {
    await fixture.close();
  }
});

test("real extension restores drafts in an open shadow-root composer", async () => {
  const fixture = await launchRealExtensionFixture();

  try {
    const page = await fixture.context.newPage();
    await page.goto(`${fixture.origin}/shadow`);

    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .querySelector("shadow-composer")
            .shadowRoot.querySelector("[data-testid='composer']")
            .getAttribute("data-typesure-bound")
        )
      )
      .toBe("true");

    await page.evaluate(() => {
      const composer = document
        .querySelector("shadow-composer")
        .shadowRoot.querySelector("[data-testid='composer']");
      composer.textContent = "shadow draft";
      composer.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          composed: true,
          inputType: "insertText",
          data: "shadow draft"
        })
      );
      composer.dispatchEvent(
        new InputEvent("beforeinput", {
          bubbles: true,
          composed: true,
          inputType: "deleteContentBackward"
        })
      );
      composer.textContent = "";
      composer.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          composed: true,
          inputType: "deleteContentBackward"
        })
      );
    });

    await expect(page.locator("[data-typesure-restore-bar]")).toBeVisible();
  } finally {
    await fixture.close();
  }
});

test("real extension restore bar matches the visual baseline", async () => {
  const fixture = await launchRealExtensionFixture();

  try {
    const page = await fixture.context.newPage();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${fixture.origin}/plain`);

    await page.locator("[data-testid='composer']").click();
    await page.keyboard.type("visual draft");
    await page.evaluate(() => {
      const composer = document.querySelector("[data-testid='composer']");
      composer.dispatchEvent(
        new InputEvent("beforeinput", {
          bubbles: true,
          inputType: "deleteContentBackward"
        })
      );
      composer.textContent = "";
      composer.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          inputType: "deleteContentBackward"
        })
      );
    });

    await expect(page.locator("[data-typesure-restore-bar]")).toBeVisible();
    await expect(page).toHaveScreenshot("real-extension-restore-bar.png", {
      animations: "disabled",
      fullPage: true
    });
  } finally {
    await fixture.close();
  }
});
