export function normalizeLaboratoryName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toUpperCase();
}
