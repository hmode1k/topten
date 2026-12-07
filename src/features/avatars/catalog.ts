// The avatar library. `id` matches the `avatars` table; `seed` decides how the picture looks (DiceBear pixel-art).
// To re-roll a look, change its seed. To add one, add a line here and a row in the `avatars` table.
export type AvatarEntry = { id: string; seed: string }

export const DEFAULT_AVATAR_ID = 'a01'

export const AVATARS: AvatarEntry[] = [
  { id: 'a01', seed: 'topten-a01' },
  { id: 'a02', seed: 'topten-a02' },
  { id: 'a03', seed: 'topten-a03' },
  { id: 'a04', seed: 'topten-a04' },
  { id: 'a05', seed: 'topten-a05' },
  { id: 'a06', seed: 'topten-a06' },
  { id: 'a07', seed: 'topten-a07' },
  { id: 'a08', seed: 'topten-a08' },
  { id: 'a09', seed: 'topten-a09' },
  { id: 'a10', seed: 'topten-a10' },
  { id: 'a11', seed: 'topten-a11' },
  { id: 'a12', seed: 'topten-a12' },
  { id: 'a13', seed: 'topten-a13' },
  { id: 'a14', seed: 'topten-a14' },
  { id: 'a15', seed: 'topten-a15' },
  { id: 'a16', seed: 'topten-a16' },
  { id: 'a17', seed: 'topten-a17' },
  { id: 'a18', seed: 'topten-a18' },
  { id: 'a19', seed: 'topten-a19' },
  { id: 'a20', seed: 'topten-a20' },
  { id: 'a21', seed: 'topten-a21' },
  { id: 'a22', seed: 'topten-a22' },
  { id: 'a23', seed: 'topten-a23' },
  { id: 'a24', seed: 'topten-a24' },
]

export function avatarSeed(id: string): string | null {
  return AVATARS.find((avatar) => avatar.id === id)?.seed ?? null
}
