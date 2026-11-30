import { ProjectSchema, SCHEMA_VERSION, type Project } from '../schema/entities'
import { validateProject } from '../validation/references'

export type ImportResult =
  | { ok: true; project: Project; warnings: string[] }
  | { ok: false; errors: string[] }

export function migrateProject(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw
  const obj = raw as Record<string, unknown>
  const ver = (obj.schemaVersion as number) ?? 0
  if (ver < SCHEMA_VERSION) {
    return { ...obj, schemaVersion: SCHEMA_VERSION }
  }
  return obj
}

export function parseImportedJson(text: string): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, errors: ['File is not valid JSON.'] }
  }
  const migrated = migrateProject(parsed)
  const result = ProjectSchema.safeParse(migrated)
  if (!result.success) {
    return {
      ok: false,
      errors: result.error.issues.map(
        (i) => `${i.path.join('.')}: ${i.message}`,
      ),
    }
  }
  const issues = validateProject(result.data)
  const errors = issues
    .filter((i) => i.severity === 'error')
    .map((i) => `${i.entityName}: ${i.message}`)
  if (errors.length) return { ok: false, errors }
  const warnings = issues
    .filter((i) => i.severity === 'warning')
    .map((i) => `${i.entityName}: ${i.message}`)
  return { ok: true, project: result.data, warnings }
}

export function exportProjectJson(project: Project): string {
  const issues = validateProject(project)
  const errors = issues.filter((i) => i.severity === 'error')
  if (errors.length) {
    throw new Error(
      `Cannot export: ${errors.map((e) => e.message).join('; ')}`,
    )
  }
  return JSON.stringify(project, null, 2)
}