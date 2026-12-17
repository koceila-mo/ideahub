import { Link } from 'react-router-dom';
import { CARD_DESCRIPTION_PREVIEW_LENGTH, formatDate } from '../constants';
import type { Idea } from '../types';
import { useAuth } from '../AuthContext';
import { ExpandableText } from './ExpandableText';

interface IdeaCardProps {
  idea: Idea;
  onVote: (idea: Idea) => void;
}

export function IdeaCard({ idea, onVote }: IdeaCardProps) {
  const { user } = useAuth();

  return (
    <article className="idea-card">
      <div className="idea-card-top">
        <span className="category">{idea.category}</span>
        {idea.is_featured && <span className="featured-badge">Pinned</span>}
      </div>

      <h2>
        <Link to={`/ideas/${idea.id}`}>{idea.title}</Link>
      </h2>

      <p className="meta">
        by {idea.author.username} • {formatDate(idea.published_at)}
      </p>

      <ExpandableText
        text={idea.description}
        limit={CARD_DESCRIPTION_PREVIEW_LENGTH}
        className="idea-description"
      />

      <div className="idea-card-actions">
        {user ? (
          <button
            className={idea.has_voted ? 'vote-button voted' : 'vote-button'}
            onClick={() => onVote(idea)}
          >
            ▲ {idea.vote_count} {idea.has_voted ? 'Voted' : 'Vote'}
          </button>
        ) : (
          <Link to="/login" className="vote-button">
            ▲ {idea.vote_count} Vote
          </Link>
        )}

        <Link to={`/ideas/${idea.id}`} className="comments-link">
          💬 {idea.comment_count} comments
        </Link>
      </div>
    </article>
  );
}
