export type CategoryStatus = 'available' | 'trending' | 'coming-soon'
export type ChallengeStatus = 'available' | 'coming-soon'
export type ChallengeDifficulty = 'easy' | 'medium' | 'hard'
export type ChallengeResult = 'won' | 'lost'

export type GameCategory = {
  id: string
  name: string
  status: CategoryStatus
}

export type GameChallenge = {
  id: string
  categoryId: string
  title: string
  description: string
  difficulty: ChallengeDifficulty
  difficultyLabel: string
  status: ChallengeStatus
  result?: ChallengeResult
}

export const categories: GameCategory[] = [
  { id: 'minecraft', name: 'ماينكرافت', status: 'available' },
  { id: 'gta-6', name: 'GTA 6', status: 'available' },
  { id: 'fortnite', name: 'فورتنايت', status: 'coming-soon' },
  { id: 'roblox', name: 'روبلوكس', status: 'available' },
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
    result: 'won',
  },
  {
    id: 'minecraft-blocks',
    categoryId: 'minecraft',
    title: 'توب 10 بلوكات',
    description: 'أشهر البلوكات اللي بنستخدمها كل يوم.',
    difficulty: 'easy',
    difficultyLabel: 'سهل',
    status: 'coming-soon',
  },
  {
    id: 'minecraft-tools',
    categoryId: 'minecraft',
    title: 'توب 10 أسلحة وأدوات',
    description: 'من السيف الخشبي للنترايت.',
    difficulty: 'medium',
    difficultyLabel: 'متوسط',
    status: 'coming-soon',
  },
  {
    id: 'minecraft-biomes',
    categoryId: 'minecraft',
    title: 'توب 10 بيومات',
    description: 'غابات، صحارى، وجبال متجمدة.',
    difficulty: 'hard',
    difficultyLabel: 'صعب',
    status: 'coming-soon',
  },
  {
    id: 'minecraft-ores',
    categoryId: 'minecraft',
    title: 'توب 10 خامات',
    description: 'الموارد اللي بنحفر عليها.',
    difficulty: 'easy',
    difficultyLabel: 'سهل',
    status: 'coming-soon',
  },
  {
    id: 'minecraft-achievements',
    categoryId: 'minecraft',
    title: 'توب 10 إنجازات',
    description: 'الإنجازات الأصعب بالعالم.',
    difficulty: 'hard',
    difficultyLabel: 'صعب',
    status: 'coming-soon',
  },
  // Placeholder challenges for testing category selection and scrolling.
  {
    id: 'minecraft-survival',
    categoryId: 'minecraft',
    title: 'توب 10 تحديات البقاء',
    description: 'أسئلة سريعة عن النجاة والاستكشاف.',
    difficulty: 'medium',
    difficultyLabel: 'متوسط',
    status: 'available',
    result: 'lost',
  },
  {
    id: 'minecraft-builds',
    categoryId: 'minecraft',
    title: 'توب 10 أفكار بناء',
    description: 'خمّن تفاصيل البناء من التلميحات.',
    difficulty: 'easy',
    difficultyLabel: 'سهل',
    status: 'available',
  },
  {
    id: 'minecraft-secrets',
    categoryId: 'minecraft',
    title: 'توب 10 أسرار ماينكرافت',
    description: 'تحديات إضافية لتجربة قائمة أطول.',
    difficulty: 'hard',
    difficultyLabel: 'صعب',
    status: 'coming-soon',
  },
  {
    id: 'gta-cars',
    categoryId: 'gta-6',
    title: 'توب 10 سيارات GTA',
    description: 'تعرّف على السيارات من تلميحات قصيرة.',
    difficulty: 'medium',
    difficultyLabel: 'متوسط',
    status: 'available',
    result: 'won',
  },
  {
    id: 'gta-missions',
    categoryId: 'gta-6',
    title: 'توب 10 مهمات GTA',
    description: 'رتّب أشهر المهمات في تحدٍ سريع.',
    difficulty: 'hard',
    difficultyLabel: 'صعب',
    status: 'available',
  },
  {
    id: 'gta-characters',
    categoryId: 'gta-6',
    title: 'توب 10 شخصيات GTA',
    description: 'تحديات تجريبية عن شخصيات اللعبة.',
    difficulty: 'easy',
    difficultyLabel: 'سهل',
    status: 'coming-soon',
  },
  {
    id: 'roblox-games',
    categoryId: 'roblox',
    title: 'توب 10 ألعاب Roblox',
    description: 'اكتشف الألعاب من وصفها المختصر.',
    difficulty: 'easy',
    difficultyLabel: 'سهل',
    status: 'available',
    result: 'lost',
  },
  {
    id: 'roblox-items',
    categoryId: 'roblox',
    title: 'توب 10 عناصر Roblox',
    description: 'تحديات تجريبية عن العناصر داخل اللعبة.',
    difficulty: 'medium',
    difficultyLabel: 'متوسط',
    status: 'available',
  },
  {
    id: 'roblox-avatars',
    categoryId: 'roblox',
    title: 'توب 10 شخصيات Roblox',
    description: 'اختبر أفكارك عن الشخصيات والتصاميم.',
    difficulty: 'hard',
    difficultyLabel: 'صعب',
    status: 'coming-soon',
  },
]

export function getChallengesForCategory(categoryId: string): GameChallenge[] {
  return challenges.filter((challenge) => challenge.categoryId === categoryId)
}
