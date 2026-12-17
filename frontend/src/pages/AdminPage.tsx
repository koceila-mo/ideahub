import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  approveIdea,
  archiveIdea,
  featureIdea,
  getAdminIdeas,
  rejectIdea,
} from '../api';
import { formatDate, STATUS_LABELS, CARD_DESCRIPTION_PREVIEW_LENGTH, MAX_REJECTION_REASON_LENGTH } from '../constants';
import type { Idea, IdeaStatus } from '../types';
import { ExpandableText } from '../components/ExpandableText';

export function AdminPage() {
  const [status, setStatus] = useState<IdeaStatus | ''>('pending');
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadIdeas() {
      setLoading(true);
      setError('');

      try {
        const data = await getAdminIdeas(status);

        if (!ignore) {
          setIdeas(data.ideas);
        }
      } catch (requestError) {
        if (!ignore) {
          setError(requestError instanceof Error ? requestError.message : 'Could not load ideas.');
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
  }, [status]);

  /** Replace an idea, or remove it when it no longer matches the current filter. */
  function updateIdeaInList(updatedIdea: Idea) {
    setIdeas((currentIdeas) => {
      if (status !== '' && status !== updatedIdea.status) {
        return currentIdeas.filter((idea) => idea.id !== updatedIdea.id);
      }

      const alreadyListed = currentIdeas.some((idea) => idea.id === updatedIdea.id);

      if (alreadyListed) {
        return currentIdeas.map((idea) =>
          idea.id === updatedIdea.id ? updatedIdea : idea
        );
      }

      return [updatedIdea, ...currentIdeas];
    });
  }

  async function handleApprove(idea: Idea) {
    setError('');

    try {
      const data = await approveIdea(idea.id);
      updateIdeaInList(data.idea);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not approve the idea.');
    }
  }

  async function handleReject(idea: Idea) {
    if (!rejectionReason.trim()) {
      setError('Please write a rejection reason.');
      return;
    }

    setError('');

    try {
      const data = await rejectIdea(idea.id, rejectionReason.trim());
      updateIdeaInList(data.idea);
      setRejectingId(null);
      setRejectionReason('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not reject the idea.');
    }
  }

  async function handleFeature(idea: Idea) {
    setError('');

    try {
      const data = await featureIdea(idea.id, !idea.is_featured);
      updateIdeaInList(data.idea);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not update the pin.');
    }
  }

  async function handleArchive(idea: Idea) {
    if (!window.confirm(`Archive "${idea.title}"? It will disappear from the public feed.`)) {
      return;
    }

    setError('');

    try {
      const data = await archiveIdea(idea.id);
      updateIdeaInList(data.idea);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not archive the idea.');
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <h1>Admin dashboard</h1>
          <p>Review submissions and moderate published ideas.</p>
        </div>

        <select
          className="status-filter"
          value={status}
          onChange={(event) => setStatus(event.target.value as IdeaStatus | '')}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {error && <p className="alert error">{error}</p>}
      {loading && <p className="muted">Loading submissions...</p>}

      {!loading && ideas.length === 0 && (
        <p className="empty">No ideas match this filter.</p>
      )}

      <div className="admin-list">
        {ideas.map((idea) => (
          <article className="admin-card" key={idea.id}>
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

            <p className="meta">
              by {idea.author.username} • {formatDate(idea.created_at)} • ▲ {idea.vote_count} votes • 💬 {idea.comment_count} comments
            </p>

            <ExpandableText
              text={idea.description}
              limit={CARD_DESCRIPTION_PREVIEW_LENGTH}
              className="idea-description"
            />

            {idea.rejection_reason && (
              <div className="rejection-box">
                <strong>Rejection reason:</strong> {idea.rejection_reason}
              </div>
            )}

            <div className="idea-card-actions">
              <Link to={`/ideas/${idea.id}`} className="button button-small">
                View
              </Link>

              {idea.status !== 'approved' && idea.status !== 'archived' && (
                <button className="button button-small" onClick={() => handleApprove(idea)}>
                  Approve
                </button>
              )}

              {idea.status !== 'archived' && (
                <button
                  className="button button-small button-warning"
                  onClick={() => {
                    setRejectingId(idea.id);
                    setRejectionReason('');
                    setError('');
                  }}
                >
                  Reject
                </button>
              )}

              {idea.status === 'approved' && (
                <button className="button button-small" onClick={() => handleFeature(idea)}>
                  {idea.is_featured ? 'Unpin' : 'Pin'}
                </button>
              )}

              {idea.status !== 'archived' && (
                <button
                  className="button button-small button-danger"
                  onClick={() => handleArchive(idea)}
                >
                  Archive
                </button>
              )}
            </div>

            {rejectingId === idea.id && (
              <div className="reject-form">
                <label htmlFor={`reason-${idea.id}`}>Rejection reason</label>
                <textarea
                  id={`reason-${idea.id}`}
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  placeholder="Explain why this idea is rejected..."
                  maxLength={MAX_REJECTION_REASON_LENGTH}
                />
                <p className="char-count">
                  {rejectionReason.length}/{MAX_REJECTION_REASON_LENGTH} characters
                </p>
                <div className="idea-card-actions">
                  <button className="button button-small" onClick={() => handleReject(idea)}>
                    Confirm rejection
                  </button>
                  <button
                    className="button button-small"
                    onClick={() => {
                      setRejectingId(null);
                      setRejectionReason('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
