import { useAvatarImage } from './useAvatarImage'

type AvatarImageProps = {
  avatarId: string | null
  className?: string
}

/** An avatar picture that fills its box; a plain purple square shows until it is ready. */
function AvatarImage({ avatarId, className = '' }: AvatarImageProps) {
  const src = useAvatarImage(avatarId)
  if (!src) return <span aria-hidden="true" className={`avatar-image avatar-image--empty ${className}`} />
  return <img alt="" className={`avatar-image ${className}`} draggable={false} src={src} />
}

export default AvatarImage
