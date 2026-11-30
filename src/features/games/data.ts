export type ChallengeDifficulty = 'easy' | 'medium' | 'hard'
export type ChallengeResult = 'won' | 'lost'

export type GameCategory = {
  id: string
  name: string
}

export type GameChallenge = {
  id: string
  categoryId: string
  title: string
  description: string
  difficulty: ChallengeDifficulty
  difficultyLabel: string
  result?: ChallengeResult
}

export const difficultyLabels: Record<ChallengeDifficulty, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'صعب',
}
