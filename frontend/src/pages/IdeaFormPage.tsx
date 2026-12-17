import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createIdea, getIdea, updateIdea } from '../api';
import { CATEGORIES, MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH } from '../constants';

export function IdeaFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const ideaId = Number(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editing) {
      return;
    }

    let ignore = false;

    async function loadIdea() {
      try {
        const data = await getIdea(ideaId);

        if (!ignore) {
          setTitle(data.idea.title);
          setDescription(data.idea.description);
          setCategory(data.idea.category);
        }
      } catch (requestError) {
        if (!ignore) {
          setError(requestError instanceof Error ? requestError.message : 'Could not load the idea.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    if (Number.isInteger(ideaId) && ideaId > 0) {
      loadIdea();
    } else {
      setError('Idea not found.');
      setLoading(false);
    }

    return () => {
      ignore = true;
    };
  }, [editing, ideaId]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const input = { title, description, category };

      const data =
        editing && ideaId > 0
          ? await updateIdea(ideaId, input)
          : await createIdea(input);

      navigate(`/ideas/${data.idea.id}`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save the idea.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="muted">Loading idea...</p>;
  }

  return (
    <section className="narrow-page">
      <h1>{editing ? 'Edit idea' : 'Propose an idea'}</h1>
      <p className="muted">
        {editing
          ? 'Saving an approved or rejected idea sends it back for admin review.'
          : 'Your idea is submitted as pending until an admin approves it.'}
      </p>

      {error && <p className="alert error">{error}</p>}

      <form className="form" onSubmit={handleSubmit}>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={MAX_TITLE_LENGTH}
          required
        />
        <p className="char-count">
          {title.length}/{MAX_TITLE_LENGTH} characters
        </p>

        <label htmlFor="category">Category</label>
        <select
          id="category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          {!CATEGORIES.includes(category) && (
            <option value={category}>{category}</option>
          )}
          {CATEGORIES.map((categoryName) => (
            <option key={categoryName} value={categoryName}>
              {categoryName}
            </option>
          ))}
        </select>

        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Explain your idea and why the community would like it."
          maxLength={MAX_DESCRIPTION_LENGTH}
          required
        />
        <p className="char-count">
          {description.length}/{MAX_DESCRIPTION_LENGTH} characters
        </p>

        <button type="submit" className="button" disabled={saving}>
          {saving ? 'Saving...' : editing ? 'Save changes' : 'Submit idea'}
        </button>
      </form>
    </section>
  );
}
