import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { fetchPlayerHearts } from '../features/hearts/api'
import AccountControl from './AccountControl'

function PlayerStatusBar() {
  const { user } = useAuth()
  const [hearts, setHearts] = useState<0 | 1 | 2 | 3 | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const userId = user?.id

  useEffect(() => {
    let current = true
    setHearts(null)
    setLoadFailed(false)
    if (!userId) return () => { current = false }

    fetchPlayerHearts()
      .then((snapshot) => {
        if (!current) return
        setHearts(snapshot.hearts)
      })
      .catch((error: unknown) => {
        console.error('Could not load player hearts:', error)
        if (current) setLoadFailed(true)
      })

    return () => { current = false }
  }, [userId])

  const metadataName = user?.user_metadata?.display_name
  // user_metadata is editable by the player, so treat it as display text only and cap its length.
  const displayName = typeof metadataName === 'string' && metadataName.trim()
    ? metadataName.trim().slice(0, 30)
    : user?.email?.split('@')[0] || 'ضيف'

  return (
    <section aria-label="حالة اللاعب" className="home-player-status" dir="rtl">
      <AccountControl />
      <div className="home-player-status__details">
        <span className="home-player-status__name" title={displayName}>{displayName}</span>
        <div className="home-player-status__meter">
          {hearts === null ? (
            <span aria-label={loadFailed ? 'تعذّر تحميل القلوب' : 'جارٍ تحميل القلوب'} className="home-player-status__loading" />
          ) : (
            <img
              alt={`${hearts} من 3 قلوب`}
              className="home-player-status__hearts"
              src={`/assets/hearts-${hearts}.png`}
            />
          )}
        </div>
      </div>
    </section>
  )
}

export default PlayerStatusBar
