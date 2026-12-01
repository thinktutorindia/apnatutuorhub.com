export interface AuditFieldChange {
  label: string;
  oldValue: unknown;
  newValue: unknown;
}

export interface ParsedAuditDetails {
  summary: string;
  editorName?: string;
  editorRole?: string;
  targetLabel?: string;
  resolutionReason?: string;
  changes: AuditFieldChange[];
}

function normalizeForCompare(v: unknown): string {
  if (v === null || v === undefined || v === "") return "";
  if (Array.isArray(v)) return JSON.stringify(v.map((x) => String(x).trim()));
  return String(v).trim();
}

export function formatAuditValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (Array.isArray(v)) return v.length > 0 ? v.join(", ") : "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
}

/**
 * Compares `[label, oldValue, newValue]` tuples and returns only the fields that actually changed.
 */
export function computeAuditDiffs(
  fields: Array<[string, unknown, unknown]>
): AuditFieldChange[] {
  const changes: AuditFieldChange[] = [];
  for (const [label, oldValue, newValue] of fields) {
    if (normalizeForCompare(oldValue) !== normalizeForCompare(newValue)) {
      changes.push({
        label,
        oldValue: oldValue ?? null,
        newValue: newValue ?? null,
      });
    }
  }
  return changes;
}

export function serializeAuditDetails(opts: {
  summary: string;
  editorName?: string;
  editorRole?: string;
  targetLabel?: string;
  resolutionReason?: string | null;
  changes?: AuditFieldChange[];
}): string {
  return JSON.stringify({
    summary: opts.summary,
    ...(opts.editorName ? { editorName: opts.editorName } : {}),
    ...(opts.editorRole ? { editorRole: opts.editorRole } : {}),
    ...(opts.targetLabel ? { targetLabel: opts.targetLabel } : {}),
    ...(opts.resolutionReason ? { resolutionReason: opts.resolutionReason } : {}),
    changesCount: opts.changes?.length ?? 0,
    changes: opts.changes ?? [],
  });
}

export function parseAuditDetails(raw?: string | null): ParsedAuditDetails {
  if (!raw) return { summary: "", changes: [] };
  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const rawChanges = Array.isArray(parsed.changes) ? parsed.changes : [];
      const changes: AuditFieldChange[] = rawChanges
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === "object"))
        .map((c) => ({
          label: String(c.label ?? "Field"),
          oldValue: c.oldValue ?? null,
          newValue: c.newValue ?? null,
        }));
      return {
        summary: typeof parsed.summary === "string" ? parsed.summary : "",
        editorName: typeof parsed.editorName === "string" ? parsed.editorName : undefined,
        editorRole: typeof parsed.editorRole === "string" ? parsed.editorRole : undefined,
        targetLabel: typeof parsed.targetLabel === "string" ? parsed.targetLabel : undefined,
        resolutionReason:
          typeof parsed.resolutionReason === "string" ? parsed.resolutionReason : undefined,
        changes,
      };
    } catch {
      // fall through to plain text
    }
  }
  return { summary: raw, changes: [] };
}
