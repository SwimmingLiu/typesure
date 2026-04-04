import { chatgptAdapter } from "./chatgpt.js";
import { claudeAdapter } from "./claude.js";
import { genericAdapter } from "./generic.js";
import { geminiAdapter } from "./gemini.js";

export function createAdapterRegistry(adapters = [
  claudeAdapter,
  chatgptAdapter,
  geminiAdapter,
  genericAdapter
]) {
  return adapters.map((adapter) => {
    const required = [
      "site",
      "hosts",
      "locateComposer",
      "readText",
      "deriveIdentity",
      "detectSubmitAttempt",
      "confirmSubmitted",
      "applyRestore",
      "healthCheck"
    ];

    for (const key of required) {
      if (!(key in adapter)) {
        throw new Error(`Adapter ${adapter.site ?? "unknown"} is missing ${key}`);
      }
    }

    return adapter;
  });
}

export function getAdapterForHost(registry, host) {
  return (
    registry.find((adapter) =>
      adapter.hosts.some((candidate) => candidate === host)
    ) ??
    registry.find((adapter) => adapter.site === "generic") ??
    null
  );
}

export const defaultAdapterRegistry = createAdapterRegistry();
