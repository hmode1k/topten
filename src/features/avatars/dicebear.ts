import { createAvatar } from '@dicebear/core'
import { pixelArt } from '@dicebear/collection'

// Loaded on demand (see useAvatarImage.ts) so the drawing code is not part of the first screen.
// The backgrounds are deep purples to match the game.
export function avatarDataUri(seed: string): string {
  return createAvatar(pixelArt, {
    seed,
    size: 128,
    backgroundColor: ['2f1f66', '3b2a78', '4c1d95', '5b3fa8'],
  }).toDataUri()
}
