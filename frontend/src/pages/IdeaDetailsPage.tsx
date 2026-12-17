import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  addComment,
  deleteComment,
  deleteIdea,
  getComments,
  getIdea,
  unvoteIdea,
  voteIdea,
} from '../api';
import { useAuth } from '../AuthContext';
import { formatDate, STATUS_LABELS, DETAILS_DESCRIPTION_PREVIEW_LENGTH, MAX_COMMENT_LENGTH } from '../constants';
import type { Comment, Idea } from '../types';
import { ExpandableText } from '../components/ExpandableText';

export function IdeaDetailsPage() {
  const { id } = useParams();
  const ideaId = Number(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [idea, setIdea] = useState<Idea | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadPage() {
      setLoading(true);
      setError('');

      try {
        const [ideaData, commentData] = await Promise.all([
          getIdea(ideaId),
          getComments(ideaId),
        ]);

        if (!ignore) {
          setIdea(ideaData.idea);
          setComments(commentData.comments);
        }
      } catch (requestError) {
        if (!ignore) {
          setError(requestError instanceof Error ? requestError.message : 'Could not load this idea.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    if (Number.isInteger(ideaId) && ideaId > 0) {
      loadPage();
    } else {
      setError('Idea not found.');
      setLoading(false);
    }

    return () => {
      ignore = true;
    };
  }, [ideaId]);

  async function handleVote() {
    if (!idea) return;

    if (!user) {
      navigate('/login');
      return;
    }

    setError('');

    try {
      const result = idea.has_voted ? await unvoteIdea(idea.id) : await voteIdea(idea.id);

      setIdea({
        ...idea,
        has_voted: result.has_voted,
        vote_count: result.vote_count,
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save your vote.');
    }
  }

  async function handleAddComment(event: FormEvent) {
    event.preventDefault();

    if (!idea) return;

    setPosting(true);
    setError('');

    try {
      const data = await addComment(idea.id, commentText);

      setComments([...comments, data.comment]);
      setIdea({ ...idea, comment_count: idea.comment_count + 1 });
      setCommentText('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not add your comment.');
    } finally {
      setPosting(false);
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!idea) return;

    if (!window.confirm('Delete this comment?')) {
      return;
    }

    setError('');

    try {
      await deleteComment(commentId);
      setComments((currentComments) =>
        currentComments.filter((comment) => comment.id !== commentId)
      );
      setIdea({ ...idea, comment_count: Math.max(0, idea.comment_count - 1) });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not delete the comment.');
    }
  }

  async function handleDeleteIdea() {
    if (!idea) return;

    if (!window.confirm('Delete this idea permanently?')) {
      return;
    }

    setError('');

    try {
      await deleteIdea(idea.id);
      navigate(user?.role === 'admin' && user.id !== idea.user_id ? '/admin' : '/my-ideas');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not delete the idea.');
    }
  }

  if (loading) {
    return <p className="muted">Loading idea...</p>;
  }

  if (!idea) {
    return (
      <section>
        <p className="alert error">{error || 'Idea not found.'}</p>
        <Link to="/">Back to the feed</Link>
      </section>
    );
  }

  const canManageIdea = user !== null && (user.id === idea.user_id || user.role === 'admin');
  const canComment = idea.status === 'approved';

  return (
    <section>
      <Link to="/" className="back-link">
        ← Back to the feed
      </Link>

      {error && <p className="alert error">{error}</p>}

      <article className="idea-details">
        <div className="idea-card-top">
          <span className="category">{idea.category}</span>
          <span className={`status-badge status-${idea.status}`}>
            {STATUS_LABELS[idea.status]}
          </span>
          {idea.is_featured && <span className="featured-badge">Pinned</span>}
        </div>

        <h1>{idea.title}</h1>

        <p className="meta">
          by {idea.author.username} • {formatDate(idea.published_at || idea.created_at)}
        </p>

        <ExpandableText
          text={idea.description}
          limit={DETAILS_DESCRIPTION_PREVIEW_LENGTH}
          className="idea-description"
        />

        {idea.status === 'rejected' && idea.rejection_reason && canManageIdea && (
          <div className="rejection-box">
            <strong>Rejection reason:</strong> {idea.rejection_reason}
          </div>
        )}

        {idea.status !== 'approved' && (
          <p className="alert info">
            This idea is {idea.status} and is not visible on the public feed.
          </p>
        )}

        <div className="idea-card-actions">
          {idea.status === 'approved' &&
            (user ? (
              <button
                className={idea.has_voted ? 'vote-button voted' : 'vote-button'}
                onClick={handleVote}
              >
                ▲ {idea.vote_count} {idea.has_voted ? 'Voted' : 'Vote'}
              </button>
            ) : (
              <Link to="/login" className="vote-button">
                ▲ {idea.vote_count} Vote
              </Link>
            ))}

          <span className="comments-link">💬 {idea.comment_count} comments</span>

          {canManageIdea && idea.status !== 'archived' && (
            <Link to={`/ideas/${idea.id}/edit`} className="button button-small">
              Edit
            </Link>
          )}

          {canManageIdea && (
            <button className="button button-small button-danger" onClick={handleDeleteIdea}>
              Delete
            </button>
          )}
        </div>
      </article>

      <section className="comments-section">
        <h2>Discussion</h2>

        {comments.length === 0 && <p className="muted">No comments yet.</p>}

        <div className="comment-list">
          {comments.map((comment) => {
            const canDeleteComment =
              user !== null && (user.id === comment.user_id || user.role === 'admin');

            return (
              <article className="comment" key={comment.id}>
                <div className="comment-top">
                  <strong>{comment.author.username}</strong>
                  <span className="meta">{formatDate(comment.created_at)}</span>
                </div>
                <p>{comment.content}</p>

                {canDeleteComment && (
                  <button
                    className="button button-small button-danger"
                    onClick={() => handleDeleteComment(comment.id)}
                  >
                    Delete
                  </button>
                )}
              </article>
            );
          })}
        </div>

        {canComment && user && (
          <form className="comment-form" onSubmit={handleAddComment}>
            <label htmlFor="comment">Add a comment</label>
            <textarea
              id="comment"
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              placeholder="Share your thoughts..."
              maxLength={MAX_COMMENT_LENGTH}
              required
            />
            <p className="char-count">
              {commentText.length}/{MAX_COMMENT_LENGTH} characters
            </p>
            <button type="submit" className="button" disabled={posting}>
              {posting ? 'Posting...' : 'Post comment'}
            </button>
          </form>
        )}

        {canComment && !user && (
          <p>
            <Link to="/login">Log in</Link> to join the discussion.
          </p>
        )}

        {!canComment && (
          <p className="muted">Comments are only open on approved ideas.</p>
        )}
      </section>
    </section>
  );
}
