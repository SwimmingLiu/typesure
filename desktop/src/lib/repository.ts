import { invoke } from "@tauri-apps/api/core";

import { getDesktopDatabase } from "./database";
import { isTauriDesktop } from "./environment";
import { emitDraftsChanged } from "./events";
import { memoryDraftRepository } from "./memoryRepository";
import { deriveTitleHint, isBlankDesktopText, normalizeDesktopText } from "./text";
import type {
  DesktopExportPayload,
  DraftRecord,
  DraftSourceType,
  DraftVersionRecord,
  VaultFilter
} from "./types";

function createId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function mapDraftRow(row: Record<string, unknown>): DraftRecord {
  return {
    draftId: String(row.draft_id),
    sourceType: row.source_type as DraftSourceType,
    sourceApp: (row.source_app as string | null) ?? null,
    sourceHost: (row.source_host as string | null) ?? null,
    titleHint: (row.title_hint as string | null) ?? null,
    currentText: String(row.current_text ?? ""),
    lastNonEmptyText: (row.last_non_empty_text as string | null) ?? null,
    status: row.status as DraftRecord["status"],
    isFavorite: Number(row.is_favorite ?? 0) === 1,
    createdAt: Number(row.created_at ?? 0),
    updatedAt: Number(row.updated_at ?? 0)
  };
}

function mapVersionRow(row: Record<string, unknown>): DraftVersionRecord {
  return {
    versionId: String(row.version_id),
    draftId: String(row.draft_id),
    text: String(row.text ?? ""),
    reason: String(row.reason ?? ""),
    createdAt: Number(row.created_at ?? 0)
  };
}

function whereClauseForFilter(filter: VaultFilter) {
  switch (filter) {
    case "favorites":
      return "AND is_favorite = 1";
    case "compose":
      return "AND source_type = 'compose'";
    case "browser":
      return "AND source_type = 'browser_mirror'";
    case "recent":
    default:
      return "";
  }
}

export async function listDrafts({
  filter = "recent",
  query = ""
}: {
  filter?: VaultFilter;
  query?: string;
} = {}) {
  if (!isTauriDesktop()) {
    return memoryDraftRepository.listDrafts({ filter, query });
  }

  const db = await getDesktopDatabase();
  const search = `%${query.trim()}%`;

  const rows = await db.select<Record<string, unknown>[]>(
    `
      SELECT *
      FROM drafts
      WHERE status = 'active'
        ${whereClauseForFilter(filter)}
        AND (
          $1 = '%%'
          OR title_hint LIKE $1
          OR current_text LIKE $1
          OR COALESCE(source_app, '') LIKE $1
          OR COALESCE(source_host, '') LIKE $1
        )
      ORDER BY updated_at DESC
    `,
    [search]
  );

  return rows.map(mapDraftRow);
}

export async function listRecentDrafts(limit = 8, query = "") {
  if (!isTauriDesktop()) {
    return memoryDraftRepository.listRecentDrafts(limit, query);
  }

  const db = await getDesktopDatabase();
  const search = `%${query.trim()}%`;
  const rows = await db.select<Record<string, unknown>[]>(
    `
      SELECT *
      FROM drafts
      WHERE status = 'active'
        AND (
          $1 = '%%'
          OR title_hint LIKE $1
          OR current_text LIKE $1
          OR COALESCE(source_app, '') LIKE $1
          OR COALESCE(source_host, '') LIKE $1
        )
      ORDER BY updated_at DESC
      LIMIT $2
    `,
    [search, limit]
  );

  return rows.map(mapDraftRow);
}

export async function getDraft(draftId: string) {
  if (!isTauriDesktop()) {
    return memoryDraftRepository.getDraft(draftId);
  }

  const db = await getDesktopDatabase();
  const rows = await db.select<Record<string, unknown>[]>(
    "SELECT * FROM drafts WHERE draft_id = $1 LIMIT 1",
    [draftId]
  );

  return rows[0] ? mapDraftRow(rows[0]) : null;
}

export async function getOrCreateComposeDraft() {
  if (!isTauriDesktop()) {
    return memoryDraftRepository.getOrCreateComposeDraft();
  }

  const db = await getDesktopDatabase();
  const existingRows = await db.select<Record<string, unknown>[]>(
    `
      SELECT *
      FROM drafts
      WHERE source_type = 'compose' AND status = 'active'
      ORDER BY updated_at DESC
      LIMIT 1
    `
  );

  if (existingRows[0]) {
    return mapDraftRow(existingRows[0]);
  }

  const now = Date.now();
  const draftId = createId("compose");
  await db.execute(
    `
      INSERT INTO drafts (
        draft_id,
        source_type,
        source_app,
        source_host,
        title_hint,
        current_text,
        last_non_empty_text,
        status,
        is_favorite,
        created_at,
        updated_at
      ) VALUES ($1, 'compose', NULL, NULL, $2, '', NULL, 'active', 0, $3, $4)
    `,
    [draftId, "Untitled draft", now, now]
  );

  const draft = await getDraft(draftId);
  if (!draft) {
    throw new Error("Failed to create compose draft");
  }

  return draft;
}

export async function saveComposeDraft({
  draftId,
  text,
  reason = "compose_autosave"
}: {
  draftId: string;
  text: string;
  reason?: string;
}) {
  if (!isTauriDesktop()) {
    const savedDraft = await memoryDraftRepository.saveComposeDraft({
      draftId,
      text,
      reason
    });
    await emitDraftsChanged({ draftId, reason });
    return savedDraft;
  }

  const db = await getDesktopDatabase();
  const existing = await getDraft(draftId);
  const now = Date.now();
  const normalized = normalizeDesktopText(text);
  const titleHint = deriveTitleHint(normalized);
  const lastNonEmptyText = isBlankDesktopText(normalized)
    ? existing?.lastNonEmptyText ?? null
    : normalized;

  if (existing) {
    await db.execute(
      `
        UPDATE drafts
        SET current_text = $1,
            last_non_empty_text = $2,
            title_hint = $3,
            updated_at = $4
        WHERE draft_id = $5
      `,
      [normalized, lastNonEmptyText, titleHint, now, draftId]
    );
  } else {
    await db.execute(
      `
        INSERT INTO drafts (
          draft_id,
          source_type,
          source_app,
          source_host,
          title_hint,
          current_text,
          last_non_empty_text,
          status,
          is_favorite,
          created_at,
          updated_at
        ) VALUES ($1, 'compose', NULL, NULL, $2, $3, $4, 'active', 0, $5, $6)
      `,
      [draftId, titleHint, normalized, lastNonEmptyText, now, now]
    );
  }

  await db.execute(
    `
      INSERT INTO draft_versions (
        version_id,
        draft_id,
        text,
        reason,
        created_at
      ) VALUES ($1, $2, $3, $4, $5)
    `,
    [createId("version"), draftId, normalized, reason, now]
  );

  await emitDraftsChanged({ draftId, reason });
  return getDraft(draftId);
}

export async function toggleFavorite(draftId: string) {
  if (!isTauriDesktop()) {
    const nextDraft = await memoryDraftRepository.toggleFavorite(draftId);
    await emitDraftsChanged({ draftId, reason: "toggle_favorite" });
    return nextDraft;
  }

  const draft = await getDraft(draftId);
  if (!draft) {
    return null;
  }

  const db = await getDesktopDatabase();
  await db.execute(
    "UPDATE drafts SET is_favorite = $1, updated_at = $2 WHERE draft_id = $3",
    [draft.isFavorite ? 0 : 1, Date.now(), draftId]
  );
  await emitDraftsChanged({ draftId, reason: "toggle_favorite" });
  return getDraft(draftId);
}

export async function deleteDraft(draftId: string) {
  if (!isTauriDesktop()) {
    await memoryDraftRepository.deleteDraft(draftId);
    await emitDraftsChanged({ draftId, reason: "delete_draft" });
    return;
  }

  const db = await getDesktopDatabase();
  await db.execute("DELETE FROM draft_versions WHERE draft_id = $1", [draftId]);
  await db.execute("DELETE FROM drafts WHERE draft_id = $1", [draftId]);
  await emitDraftsChanged({ draftId, reason: "delete_draft" });
}

export async function clearComposeDraft(draftId: string) {
  if (!isTauriDesktop()) {
    const nextDraft = await memoryDraftRepository.clearComposeDraft(draftId);
    await emitDraftsChanged({ draftId, reason: "compose_clear" });
    return nextDraft;
  }

  await deleteDraft(draftId);
  return getOrCreateComposeDraft();
}

export async function exportDesktopState(): Promise<DesktopExportPayload> {
  if (!isTauriDesktop()) {
    return memoryDraftRepository.exportDesktopState();
  }

  const db = await getDesktopDatabase();
  const drafts = await db.select<Record<string, unknown>[]>(
    "SELECT * FROM drafts ORDER BY updated_at DESC"
  );
  const versions = await db.select<Record<string, unknown>[]>(
    "SELECT * FROM draft_versions ORDER BY created_at DESC"
  );

  return {
    drafts: drafts.map(mapDraftRow),
    versions: versions.map(mapVersionRow),
    settings: {}
  };
}

export async function exportDesktopStateToDownloads(settings: Record<string, unknown>) {
  const payload = await exportDesktopState();
  const fileName = `typesure-desktop-export-${Date.now()}.json`;
  const contents = JSON.stringify(
    {
      ...payload,
      settings
    },
    null,
    2
  );

  if (!isTauriDesktop()) {
    return contents;
  }

  return invoke<string>("export_local_data", {
    fileName,
    contents
  });
}

export async function resetDesktopState() {
  if (!isTauriDesktop()) {
    await memoryDraftRepository.resetDesktopState();
    await emitDraftsChanged({ reason: "reset_local_data" });
    return;
  }

  const db = await getDesktopDatabase();
  await db.execute("DELETE FROM draft_versions");
  await db.execute("DELETE FROM drafts");
  await emitDraftsChanged({ reason: "reset_local_data" });
}
