function buttonMarkup(action, label, emphasized = false) {
  return `<button type="button" data-typesure-action="${action}" ${
    emphasized ? 'data-typesure-emphasis="true"' : ""
  }>${label}</button>`;
}

function bindAction(root, action, handler) {
  root
    .querySelector(`[data-typesure-action='${action}']`)
    ?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      void Promise.resolve(handler?.()).catch(() => {});
    });
}

export function createRestoreBar({
  mode = "restore",
  site,
  message,
  autoHideMs = 5000,
  onRestore,
  onReplace,
  onCopy,
  onDismiss
}) {
  const root = document.createElement("aside");
  root.setAttribute("data-typesure-restore-bar", mode);
  root.setAttribute("data-typesure-site", site);
  root.setAttribute("data-typesure-hovered", "false");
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
        right: 16px;
        bottom: 16px;
        z-index: 2147483647;
        width: min(360px, calc(100vw - 24px));
        color: #11211f;
        font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        opacity: 0.58;
        transform: translateY(0);
        transition:
          opacity 180ms ease,
          transform 180ms ease,
          filter 180ms ease;
        filter: saturate(0.92);
      }
      [data-typesure-restore-bar][data-typesure-hovered="true"] {
        opacity: 1;
        transform: translateY(-2px);
        filter: saturate(1);
      }
      [data-typesure-shell="true"] {
        background: rgba(247, 244, 233, 0.48);
        backdrop-filter: blur(12px);
        border: 1px solid rgba(17, 33, 31, 0.06);
        border-radius: 14px;
        box-shadow: 0 10px 24px rgba(17, 33, 31, 0.08);
        padding: 12px 14px;
      }
      [data-typesure-restore-bar][data-typesure-hovered="true"] [data-typesure-shell="true"] {
        background: rgba(247, 244, 233, 0.88);
        border-color: rgba(17, 33, 31, 0.12);
        box-shadow: 0 14px 32px rgba(17, 33, 31, 0.16);
      }
      [data-typesure-copy="true"] {
        display: grid;
        gap: 3px;
        margin-bottom: 10px;
      }
      [data-typesure-copy="true"] strong {
        font-size: 12px;
        letter-spacing: 0.01em;
      }
      [data-typesure-copy="true"] span {
        color: rgba(17, 33, 31, 0.92);
      }
      [data-typesure-actions="true"] {
        display: flex;
        gap: 6px;
        justify-content: flex-end;
        flex-wrap: wrap;
      }
      [data-typesure-actions="true"] button {
        border: 0;
        border-radius: 999px;
        background: rgba(221, 229, 222, 0.88);
        color: #11211f;
        cursor: pointer;
        font-size: 12px;
        padding: 7px 11px;
      }
      [data-typesure-actions="true"] button[data-typesure-emphasis="true"] {
        background: #11211f;
        color: #f6f0e3;
      }
    `;
    document.head.append(style);
  }

  let autoHideTimer = null;
  let settled = false;

  function clearAutoHideTimer() {
    if (!autoHideTimer) {
      return;
    }

    window.clearTimeout(autoHideTimer);
    autoHideTimer = null;
  }

  function scheduleAutoHide() {
    clearAutoHideTimer();
    if (!autoHideMs || settled) {
      return;
    }

    autoHideTimer = window.setTimeout(() => {
      autoHideTimer = null;
      settled = true;
      void Promise.resolve(onDismiss?.()).catch(() => {});
    }, autoHideMs);
  }

  root.addEventListener("mouseenter", () => {
    root.setAttribute("data-typesure-hovered", "true");
    clearAutoHideTimer();
  });

  root.addEventListener("mouseleave", () => {
    root.setAttribute("data-typesure-hovered", "false");
    scheduleAutoHide();
  });

  bindAction(root, "restore", onRestore);
  bindAction(root, "replace", onReplace);
  bindAction(root, "copy", onCopy);
  bindAction(root, "dismiss", onDismiss);

  return {
    element: root,
    mount(targetDocument = document) {
      targetDocument.body.append(root);
      scheduleAutoHide();
    },
    destroy() {
      settled = true;
      clearAutoHideTimer();
      root.remove();
    }
  };
}
