import { difficultyLabels } from '../games/data'
import type { Suggestion, VoteValue } from './api'

type SuggestionCardProps = {
  suggestion: Suggestion
  voting: boolean
  onVote: (suggestion: Suggestion, direction: 1 | -1) => void
}

function SuggestionCard({ suggestion, voting, onVote }: SuggestionCardProps) {
  const { title, description, categoryName, difficulty, authorName, score, myVote, isMine } = suggestion

  function voteButton(direction: 1 | -1, label: string, symbol: string) {
    const active: VoteValue = direction
    return (
      <button
        aria-label={label}
        aria-pressed={myVote === active}
        className={`suggestion-vote__button${myVote === active ? ' is-active' : ''}`}
        disabled={voting || isMine}
        onClick={() => onVote(suggestion, direction)}
        type="button"
      >
        {symbol}
      </button>
    )
  }

  return (
    <article className="suggestion-card">
      <div className="suggestion-card__copy">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
        <div className="suggestion-card__meta">
          {categoryName && <span className="suggestion-card__tag">{categoryName}</span>}
          {difficulty && <span className="suggestion-card__tag">{difficultyLabels[difficulty]}</span>}
          {authorName && <span>اقترحه: {authorName}</span>}
        </div>
      </div>
      <div className="suggestion-vote" dir="ltr" role="group" aria-label="التصويت">
        {voteButton(1, 'تصويت إيجابي', '▲')}
        <span aria-label={`النتيجة ${score}`} className="suggestion-vote__score">{score}</span>
        {voteButton(-1, 'تصويت سلبي', '▼')}
      </div>
    </article>
  )
}

export default SuggestionCard
