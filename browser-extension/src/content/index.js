import { defaultAdapterRegistry } from "../adapters/index.js";
import { createBrowserController } from "./controller.js";

async function bootstrap() {
  let context = {
    tabId: null,
    incognito: false
  };

  try {
    context =
      (await chrome.runtime.sendMessage({
        type: "typesure:get-tab-context"
      })) ?? context;
  } catch {
    // Continue in degraded local mode when runtime messaging is unavailable.
  }

  const controller = createBrowserController({
    adapterRegistry: defaultAdapterRegistry,
    dbName: "typesure-drafts",
    document,
    incognito: context.incognito,
    location: window.location,
    runtime: chrome.runtime,
    tabId: context.tabId
  });

  await controller.start();
}

void bootstrap();
