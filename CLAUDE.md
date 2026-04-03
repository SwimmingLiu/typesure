# Project Notes

## Packaging Workflow

- After every successful browser extension build/package step, always produce the distributable zip under `browser-extension/`.
- After creating that zip, always extract it into a sibling directory with the same base name.
- Current convention:
  - zip: `browser-extension/TypeSure-<version>-chromium.zip`
  - extracted dir: `browser-extension/TypeSure-<version>-chromium/`
- If the extracted directory already exists, replace it with the fresh contents from the newest zip.
- The extracted directory is for quick inspection and manual distribution convenience after packaging.
