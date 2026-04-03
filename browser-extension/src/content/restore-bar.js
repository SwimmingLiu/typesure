function buttonMarkup(action, label, emphasized = false) {
  return `<button type="button" data-typesure-action="${action}" ${
    emphasized ? 'data-typesure-emphasis="true"' : ""
  }>${label}</button>`;
}

export function createRestoreBar({
  mode = "restore",
  site,
  message,
  onRestore,
  onReplace,
  onCopy,
  onDismiss
}) {
  const root = document.createElement("aside");
  root.setAttribute("data-typesure-restore-bar", mode);
  root.setAttribute("data-typesure-site", site);
  root.innerHTML = `
    <div data-typesure-shell="true">
      <div data-typesure-copy="true">
        <strong>TypeSure</strong>
        <span>${message}</span>
      </div>
      <div data-typesure-actions="true">
        ${
          mode === "restore"
            ? buttonMarkup("restore", "Restore", true)
            : buttonMarkup("replace", "Replace", true)
        }
        ${buttonMarkup("copy", "Copy")}
        ${buttonMarkup("dismiss", "Dismiss")}
      </div>
    </div>
  `;

  const styleId = "typesure-restore-bar-style";
  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      [data-typesure-restore-bar] {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 2147483647;
        width: min(440px, calc(100vw - 32px));
        color: #11211f;
        font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      [data-typesure-shell="true"] {
        background: rgba(247, 244, 233, 0.98);
        border: 1px solid rgba(17, 33, 31, 0.16);
        border-radius: 16px;
        box-shadow: 0 14px 28px rgba(17, 33, 31, 0.18);
        padding: 14px 16px;
      }
      [data-typesure-copy="true"] {
        display: grid;
        gap: 4px;
        margin-bottom: 12px;
      }
      [data-typesure-actions="true"] {
        display: flex;
        gap: 8px;
        justify-content: flex-end;
      }
      [data-typesure-actions="true"] button {
        border: 0;
        border-radius: 999px;
        background: #dde5de;
        color: #11211f;
        cursor: pointer;
        padding: 8px 12px;
      }
      [data-typesure-actions="true"] button[data-typesure-emphasis="true"] {
        background: #11211f;
        color: #f6f0e3;
      }
    `;
    document.head.append(style);
  }

  root
    .querySelector("[data-typesure-action='restore']")
    ?.addEventListener("click", () => onRestore?.());
  root
    .querySelector("[data-typesure-action='replace']")
    ?.addEventListener("click", () => onReplace?.());
  root
    .querySelector("[data-typesure-action='copy']")
    ?.addEventListener("click", () => onCopy?.());
  root
    .querySelector("[data-typesure-action='dismiss']")
    ?.addEventListener("click", () => onDismiss?.());

  return {
    element: root,
    mount() {
      document.body.append(root);
    },
    destroy() {
      root.remove();
    }
  };
}
