export async function writeTextToClipboard(
  text,
  {
    document = window.document,
    navigatorObject = navigator
  } = {}
) {
  if (!text) {
    return false;
  }

  if (navigatorObject?.clipboard?.writeText) {
    try {
      await navigatorObject.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to the legacy execCommand path below.
    }
  }

  if (!document?.body?.append) {
    return false;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "true");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  textarea.style.inset = "0";

  document.body.append(textarea);
  textarea.focus();
  textarea.select();

  try {
    return Boolean(document.execCommand?.("copy"));
  } finally {
    textarea.remove();
  }
}
