export interface SM2Input {
  repetitions: number
  ef: number
  interval: number
}

export interface SM2Result {
  repetitions: number
  ef: number
  interval: number
  nextReview: number
}

export function calculateSM2(rating: 1 | 2 | 3 | 4, prev: SM2Input): SM2Result {
  let { repetitions, ef, interval } = prev
  const quality = rating === 1 ? 0 : rating === 2 ? 3 : rating === 3 ? 4 : 5
  ef = ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  ef = Math.max(1.3, ef)

  if (rating <= 2) {
    repetitions = 0
    interval = rating === 1 ? 1 : 3
  } else {
    repetitions += 1
    if (repetitions === 1) interval = 1
    else if (repetitions === 2) interval = 6
    else interval = Math.round(interval * ef)
  }

  const nextReview = Date.now() + interval * 24 * 3600 * 1000
  return { repetitions, ef, interval, nextReview }
}

export function calculateFamiliarity(repetitions: number, rating: 1 | 2 | 3 | 4): number {
  let base = repetitions * 20
  if (rating === 4) base += 20
  else if (rating === 3) base += 10
  return Math.min(100, base)
}

export function getStatusFromFamiliarity(familiarity: number): 'learning' | 'mastered' {
  return familiarity >= 80 ? 'mastered' : 'learning'
}
