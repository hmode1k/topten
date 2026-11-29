export type CategoryStatus = 'available' | 'trending' | 'coming-soon'
export type ChallengeStatus = 'available' | 'coming-soon'
export type ChallengeDifficulty = 'easy' | 'medium' | 'hard'

export type GameCategory = {
  id: string
  name: string
  status: CategoryStatus
  statusLabel: string
}

export type GameChallenge = {
  id: string
  categoryId: string
  title: string
  description: string
  difficulty: ChallengeDifficulty
  difficultyLabel: string
  status: ChallengeStatus
  statusLabel: string
}

export const categories: GameCategory[] = [
  { id: 'minecraft', name: 'ماينكرافت', status: 'available', statusLabel: 'متاح' },
  { id: 'gta-6', name: 'GTA 6', status: 'trending', statusLabel: 'ترند' },
  { id: 'fortnite', name: 'فورتنايت', status: 'coming-soon', statusLabel: 'قريباً' },
  { id: 'roblox', name: 'روبلوكس', status: 'coming-soon', statusLabel: 'قريباً' },
]

export const challenges: GameChallenge[] = [
  {
    id: 'minecraft-mobs',
    categoryId: 'minecraft',
    title: 'توب 10 موبّات',
    description: 'كريبر، إندرمان، زومبي... كم موب بتعرف؟',
    difficulty: 'medium',
    difficultyLabel: 'متوسط',
    status: 'available',
    statusLabel: 'متاح',
  },
  {
    id: 'minecraft-blocks',
    categoryId: 'minecraft',
    title: 'توب 10 بلوكات',
    description: 'أشهر البلوكات اللي بنستخدمها كل يوم.',
    difficulty: 'easy',
    difficultyLabel: 'سهل',
    status: 'coming-soon',
    statusLabel: 'قريباً',
  },
  {
    id: 'minecraft-tools',
    categoryId: 'minecraft',
    title: 'توب 10 أسلحة وأدوات',
    description: 'من السيف الخشبي للنترايت.',
    difficulty: 'medium',
    difficultyLabel: 'متوسط',
    status: 'coming-soon',
    statusLabel: 'قريباً',
  },
  {
    id: 'minecraft-biomes',
    categoryId: 'minecraft',
    title: 'توب 10 بيومات',
    description: 'غابات، صحارى، وجبال متجمدة.',
    difficulty: 'hard',
    difficultyLabel: 'صعب',
    status: 'coming-soon',
    statusLabel: 'قريباً',
  },
  {
    id: 'minecraft-ores',
    categoryId: 'minecraft',
    title: 'توب 10 خامات',
    description: 'الموارد اللي بنحفر عليها.',
    difficulty: 'easy',
    difficultyLabel: 'سهل',
    status: 'coming-soon',
    statusLabel: 'قريباً',
  },
  {
    id: 'minecraft-achievements',
    categoryId: 'minecraft',
    title: 'توب 10 إنجازات',
    description: 'الإنجازات الأصعب بالعالم.',
    difficulty: 'hard',
    difficultyLabel: 'صعب',
    status: 'coming-soon',
    statusLabel: 'قريباً',
  },
]

export function getChallengesForCategory(categoryId: string): GameChallenge[] {
  return challenges.filter((challenge) => challenge.categoryId === categoryId)
}
