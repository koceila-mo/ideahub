import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteIdea, getMyIdeas } from '../api';
import { formatDate, STATUS_LABELS, CARD_DESCRIPTION_PREVIEW_LENGTH } from '../constants';
import type { Idea } from '../types';
import { ExpandableText } from '../components/ExpandableText';

export function MyIdeasPage() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadIdeas() {
      try {
        const data = await getMyIdeas();

        if (!ignore) {
          setIdeas(data.ideas);
        }
      } catch (requestError) {
        if (!ignore) {
          setError(requestError instanceof Error ? requestError.message : 'Could not load your ideas.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadIdeas();

    return () => {
      ignore = true;
    };
  }, []);

  async function handleDelete(idea: Idea) {
    if (!window.confirm(`Delete "${idea.title}" permanently?`)) {
      return;
    }

    setError('');

    try {
      await deleteIdea(idea.id);
      setIdeas((currentIdeas) => currentIdeas.filter((currentIdea) => currentIdea.id !== idea.id));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not delete the idea.');
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <h1>My ideas</h1>
          <p>Track your submissions, edit them or withdraw them.</p>
        </div>
        <Link to="/ideas/new" className="button">
          Propose an idea
        </Link>
      </div>

      {error && <p className="alert error">{error}</p>}
      {loading && <p className="muted">Loading your ideas...</p>}

      {!loading && ideas.length === 0 && (
        <p className="empty">You have not submitted any ideas yet.</p>
      )}

      <div className="my-idea-list">
        {ideas.map((idea) => (
          <article className="my-idea-card" key={idea.id}>
            <div className="idea-card-top">
              <span className="category">{idea.category}</span>
              <span className={`status-badge status-${idea.status}`}>
                {STATUS_LABELS[idea.status]}
              </span>
              {idea.is_featured && <span className="featured-badge">Pinned</span>}
            </div>

            <h2>
              <Link to={`/ideas/${idea.id}`}>{idea.title}</Link>
            </h2>

            <p className="meta">Submitted {formatDate(idea.created_at)}</p>
            <ExpandableText
              text={idea.description}
              limit={CARD_DESCRIPTION_PREVIEW_LENGTH}
              className="idea-description"
            />

            <p className="meta">
              ▲ {idea.vote_count} votes • 💬 {idea.comment_count} comments
            </p>

            {idea.status === 'rejected' && idea.rejection_reason && (
              <div className="rejection-box">
                <strong>Rejection reason:</strong> {idea.rejection_reason}
              </div>
            )}

            <div className="idea-card-actions">
              <Link to={`/ideas/${idea.id}`} className="button button-small">
                View
              </Link>

              {idea.status !== 'archived' && (
                <Link to={`/ideas/${idea.id}/edit`} className="button button-small">
                  Edit
                </Link>
              )}

              <button
                className="button button-small button-danger"
                onClick={() => handleDelete(idea)}
              >
                Withdraw
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
