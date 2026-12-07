import { useEffect, useState } from 'react'

type LoseHeartBreakProps = {
  /** Hearts the player still has after this loss (0, 1 or 2). */
  heartsLeft: 0 | 1 | 2
}

// The break clip is placed over the heart that was just lost. In the hearts image the filled hearts
// come first, so the lost one is the first empty slot, which is the same number as the hearts left.
// Slot positions are measured on the 800x315 hearts image (188px apart).
const SLOT_STEP = 188
const CLIP_LEFT = 108
const CLIP_TOP = 86
const IMAGE_WIDTH = 800
const IMAGE_HEIGHT = 315
const CLIP_WIDTH = 208
const CLIP_HEIGHT = 176
const GIVE_UP_AFTER_MS = 1800

function prefersReducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Shows the player's hearts with the one they just lost breaking, so the cost of a loss is clear.
function LoseHeartBreak({ heartsLeft }: LoseHeartBreakProps) {
  const [skipClip] = useState(prefersReducedMotion)
  const [clipReady, setClipReady] = useState(false)
  const [clipFailed, setClipFailed] = useState(false)
  const [clipDone, setClipDone] = useState(false)
  const showClip = !skipClip && !clipFailed
  const visible = skipClip || clipFailed || clipReady

  // If the clip is slow to load, show the hearts as they are now instead of waiting.
  useEffect(() => {
    if (skipClip || clipReady) return
    const timer = window.setTimeout(() => setClipFailed(true), GIVE_UP_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [skipClip, clipReady])

  return (
    <div
      aria-label={`خسرت قلباً. تبقّى لك ${heartsLeft} من 3`}
      className={`lose-hearts${visible ? ' is-visible' : ''}`}
      role="img"
    >
      <img alt="" className="lose-hearts__base" src={`/assets/hearts-${heartsLeft}.png`} />
      {showClip && (
        <video
          aria-hidden="true"
          autoPlay
          className={`lose-hearts__clip${clipDone ? ' is-done' : ''}`}
          muted
          onEnded={() => setClipDone(true)}
          onError={() => setClipFailed(true)}
          onLoadedData={() => setClipReady(true)}
          playsInline
          src="/videos/heart-break.webm"
          style={{
            left: `${((CLIP_LEFT + SLOT_STEP * heartsLeft) / IMAGE_WIDTH) * 100}%`,
            top: `${(CLIP_TOP / IMAGE_HEIGHT) * 100}%`,
            width: `${(CLIP_WIDTH / IMAGE_WIDTH) * 100}%`,
            height: `${(CLIP_HEIGHT / IMAGE_HEIGHT) * 100}%`,
          }}
        />
      )}
    </div>
  )
}

export default LoseHeartBreak
