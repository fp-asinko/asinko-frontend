/**
 * A text as searches compare it: lower case and without accents ("Árbol" → "arbol"). Shared by the
 * searches that ignore both (specs/message-compose DNM-3).
 */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}
