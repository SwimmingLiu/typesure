import { useEffect, useState } from "react";

import { initializeDesktopBootstrap } from "../lib/bootstrap";

export function BootstrapSurface() {
  const [status, setStatus] = useState("Initializing TypeSure Desktop...");

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        await initializeDesktopBootstrap();
        if (!cancelled) {
          setStatus("TypeSure Desktop is running in the menu bar.");
        }
      } catch (error) {
        if (!cancelled) {
          setStatus(
            error instanceof Error ? error.message : "Desktop bootstrap failed."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="bootstrap-shell">
      <section className="bootstrap-card">
        <h1>TypeSure Desktop</h1>
        <p>{status}</p>
      </section>
    </main>
  );
}
