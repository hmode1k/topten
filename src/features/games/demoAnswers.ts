export type DemoAnswer = {
  id: string
  label: string
  aliases: string[]
}

// Temporary browser-side answers for UI testing. Move these to a protected backend before release.
export const demoChallengeAnswers: Record<string, DemoAnswer[]> = {
  'minecraft-mobs': [
    { id: 'zombie', label: 'Zombie', aliases: ['زومبي'] },
    { id: 'creeper', label: 'Creeper', aliases: ['كريبر'] },
    { id: 'skeleton', label: 'Skeleton', aliases: ['سكلتون', 'هيكل عظمي'] },
    { id: 'enderman', label: 'Enderman', aliases: ['إنديرمان', 'إندرمان'] },
    { id: 'spider', label: 'Spider', aliases: ['عنكبوت'] },
    { id: 'witch', label: 'Witch', aliases: ['ساحرة'] },
    { id: 'slime', label: 'Slime', aliases: ['سلايم'] },
    { id: 'villager', label: 'Villager', aliases: ['قروي'] },
    { id: 'iron-golem', label: 'Iron Golem', aliases: ['آيرون جولم', 'ايرون جولم'] },
    { id: 'warden', label: 'Warden', aliases: ['واردن'] },
  ],
}
