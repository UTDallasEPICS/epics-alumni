export type Semester = {
  term: 'Spring' | 'Summer' | 'Fall'
  year: number
}

export function parseSemester(value: string): Semester {
  const cleaned = value.trim()

  const longFormat = cleaned.match(/^(Spring|Summer|Fall)\s+(\d{4})$/i)

  if (longFormat) {
    const rawTerm = longFormat[1]!.toLowerCase()

    const term: Semester['term'] =
      rawTerm === 'spring' ? 'Spring' : rawTerm === 'summer' ? 'Summer' : 'Fall'

    return {
      term,
      year: Number(longFormat[2]!),
    }
  }

  const shortFormat = cleaned.match(/^(SU|S|F)(\d{2})$/i)

  if (shortFormat) {
    const code = shortFormat[1]!.toUpperCase()

    const term: Semester['term'] = code === 'S' ? 'Spring' : code === 'SU' ? 'Summer' : 'Fall'

    return {
      term,
      year: 2000 + Number(shortFormat[2]!),
    }
  }

  throw new Error(`Unsupported semester format: "${value}"`)
}

export function termRank(term: string) {
  if (term === 'Spring') {
    return 1
  }

  if (term === 'Summer') {
    return 2
  }

  return 3
}

export function semesterRank(term: string, year: number) {
  return year * 10 + termRank(term)
}
