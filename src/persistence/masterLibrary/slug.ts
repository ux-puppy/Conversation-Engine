export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 80)
}

export function interestId(name: string): string {
  return `interest_${slugify(name)}`
}

export function actionId(name: string): string {
  return `action_${slugify(name)}`
}

export function flagId(name: string): string {
  return `nflag_${slugify(name)}`
}

export function traitId(name: string): string {
  return `trait_${slugify(name)}`
}

export function prefId(name: string): string {
  return `pref_${slugify(name)}`
}

export function skillId(name: string): string {
  return `skill_${slugify(name)}`
}

export function catId(slug: string): string {
  return `cat_${slug}`
}

export function ruleId(slug: string): string {
  return `rule_${slug}`
}

export function dlgId(slug: string): string {
  return `dlg_${slug}`
}