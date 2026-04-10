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
      <title>TypeSure Diagnostics Fixture</title>
    </head>
    <body>${body}</body>
  </html>`;
}

function createServer() {
  const shadowComposer =
    '<section data-testid="chat-input"><div contenteditable="true" data-testid="composer" role="textbox"></div></section>';
  const htmlByPath = {
    "/shadow": pageShell(
      `${'<shadow-composer></shadow-composer>'}
      <script>
        class ShadowComposer extends HTMLElement {
          connectedCallback() {
            const root = this.attachShadow({ mode: "open" });
            root.innerHTML = ${JSON.stringify(shadowComposer)};
          }
        }
        customElements.define("shadow-composer", ShadowComposer);
      </script>`
    )
  };

  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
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
      return `http://127.0.0.1:${server.address().port}`;
    },
    async close() {
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve()))
      );
    }
  };
}

async function launchFixture() {
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), "typesure-options-diagnostics-"));
  const server = createServer();
  const origin = await server.start();
  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [
      `--disable-extensions-except=${EXTENSION_DIR}`,
      `--load-extension=${EXTENSION_DIR}`
    ]
  });

  let [serviceWorker] = context.serviceWorkers();
  if (!serviceWorker) {
    serviceWorker = await context.waitForEvent("serviceworker", { timeout: 10_000 });
  }

  return {
    context,
    extensionId: new URL(serviceWorker.url()).host,
    origin,
    async close() {
      await context.close();
      await server.close();
      await rm(userDataDir, { recursive: true, force: true });
    }
  };
}

async function normalizeDiagnosticsTimestamps(page) {
  await page.evaluate(() => {
    const normalize = (text) =>
      String(text ?? "")
        .replace(/Captured at: .+$/g, "Captured at: <time>")
        .replace(/• \d{1,2}\/\d{1,2}\/\d{4}.+$/g, "• <time>");

    const selectors = [
      "[data-diagnostics-binding='true']",
      "[data-diagnostics-failure='true']",
      "[data-diagnostics-events='true'] li"
    ];

    for (const selector of selectors) {
      for (const element of document.querySelectorAll(selector)) {
        element.textContent = normalize(element.textContent);
      }
    }
  });
}

test("options diagnostics shows the latest composer binding details", async () => {
  const fixture = await launchFixture();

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
      composer.textContent = "diagnostics draft";
      composer.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          composed: true,
          inputType: "insertText",
          data: "diagnostics draft"
        })
      );
    });

    const optionsPage = await fixture.context.newPage();
    await optionsPage.goto(`chrome-extension://${fixture.extensionId}/options.html`);

    await expect(optionsPage.locator("[data-diagnostics-binding='true']")).toContainText(
      "DIV"
    );
    await expect(optionsPage.locator("[data-diagnostics-binding='true']")).toContainText(
      "Shadow DOM"
    );
  } finally {
    await fixture.close();
  }
});

test("options diagnostics matches the visual baseline", async () => {
  const fixture = await launchFixture();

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
      composer.textContent = "diagnostics visual draft";
      composer.dispatchEvent(
        new InputEvent("input", {
          bubbles: true,
          composed: true,
          inputType: "insertText",
          data: "diagnostics visual draft"
        })
      );
    });

    const optionsPage = await fixture.context.newPage();
    await optionsPage.setViewportSize({ width: 1280, height: 1100 });
    await optionsPage.goto(`chrome-extension://${fixture.extensionId}/options.html`);

    await expect(optionsPage.locator("[data-diagnostics-binding='true']")).toBeVisible();
    await optionsPage.waitForTimeout(1200);
    await normalizeDiagnosticsTimestamps(optionsPage);
    await expect(optionsPage).toHaveScreenshot("options-diagnostics-panel.png", {
      animations: "disabled",
      fullPage: true
    });
  } finally {
    await fixture.close();
  }
});
