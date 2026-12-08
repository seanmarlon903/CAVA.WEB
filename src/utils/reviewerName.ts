const namePart = /^\p{L}[\p{L}\p{M}'’.-]*$/u
const letter = /^\p{L}$/u
const maskedName = /^(?:\p{L}|\p{L}[\p{L}\p{M}'’.-]* \p{L})\*{4}$/u

export function publicReviewerName(name: string): string {
  const normalized = name.trim().replace(/\s+/g, ' ')
  if (normalized === 'Reviewer' || maskedName.test(normalized)) return normalized
  if (normalized.includes('@')) return 'Reviewer'

  const parts = normalized.split(' ')
  const first = parts[0]
  if (!namePart.test(first)) return 'Reviewer'

  const firstLetter = Array.from(first)[0]
  const lastLetter = Array.from(parts[parts.length - 1])[0]
  if (parts.length === 1 || !letter.test(lastLetter)) return firstLetter + '****'

  const initial = Array.from(lastLetter.toUpperCase())[0]
  return Array.from(first).slice(0, 44).join('') + ' ' + initial + '****'
}
