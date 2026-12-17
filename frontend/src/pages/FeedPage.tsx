import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getIdeas, unvoteIdea, voteIdea } from '../api';
import { useAuth } from '../AuthContext';
import { IdeaCard } from '../components/IdeaCard';
import { CATEGORIES } from '../constants';
import type { Idea, Pagination } from '../types';

export function FeedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadIdeas() {
      setLoading(true);
      setError('');

      try {
        const data = await getIdeas({
          search,
          category,
          sort,
          page,
          limit: 10,
        });

        if (!ignore) {
          setIdeas(data.ideas);
          setPagination(data.pagination);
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
  }, [search, category, sort, page]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function handleVote(idea: Idea) {
    if (!user) {
      navigate('/login');
      return;
    }

    setError('');

    try {
      const result = idea.has_voted ? await unvoteIdea(idea.id) : await voteIdea(idea.id);

      setIdeas((currentIdeas) =>
        currentIdeas.map((currentIdea) =>
          currentIdea.id === idea.id
            ? {
                ...currentIdea,
                has_voted: result.has_voted,
                vote_count: result.vote_count,
              }
            : currentIdea
        )
      );
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save your vote.');
    }
  }

  return (
    <section>
      <div className="page-heading">
        <div>
          <h1>Community ideas</h1>
          <p>Browse approved ideas, vote for your favourites and join the discussion.</p>
        </div>
        {user && (
          <Link to="/ideas/new" className="button">
            Propose an idea
          </Link>
        )}
      </div>

      <form className="filters" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search ideas..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />

        <select
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((categoryName) => (
            <option key={categoryName} value={categoryName}>
              {categoryName}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(event) => {
            setSort(event.target.value);
            setPage(1);
          }}
        >
          <option value="recent">Most recent</option>
          <option value="popular">Most popular</option>
        </select>

        <button type="submit" className="button">
          Search
        </button>
      </form>

      {error && <p className="alert error">{error}</p>}

      {loading && <p className="muted">Loading ideas...</p>}

      {!loading && ideas.length === 0 && (
        <p className="empty">No approved ideas found. Try another search or category.</p>
      )}

      {!loading && ideas.length > 0 && (
        <div className="idea-list">
          {ideas.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} onVote={handleVote} />
          ))}
        </div>
      )}

      {pagination && pagination.total_pages > 1 && (
        <div className="pagination">
          <button
            className="button button-small"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>

          <span>
            Page {pagination.page} of {pagination.total_pages}
          </span>

          <button
            className="button button-small"
            disabled={page >= pagination.total_pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
