import { queryRows } from '../config/database';
import { IdeaRow, IdeaWithDetails } from '../types/models';
import { AppError } from '../utils/AppError';

export const IDEA_SELECT = `
  SELECT
    i.id,
    i.user_id,
    i.title,
    i.description,
    i.category,
    i.status,
    i.is_featured,
    i.rejection_reason,
    i.created_at,
    i.published_at,
    i.updated_at,
    u.username AS author_username,
    u.full_name AS author_full_name,
    u.avatar_url AS author_avatar_url,
    (SELECT COUNT(*) FROM votes v WHERE v.idea_id = i.id) AS vote_count,
    (SELECT COUNT(*) FROM comments c WHERE c.idea_id = i.id) AS comment_count,
    EXISTS(
      SELECT 1 FROM votes v WHERE v.idea_id = i.id AND v.user_id = ?
    ) AS has_voted
  FROM ideas i
  JOIN users u ON u.id = i.user_id
`;

/** Convert a database idea row into the shape returned by the API. */
export function formatIdea(row: IdeaWithDetails) {
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    description: row.description,
    category: row.category,
    status: row.status,
    is_featured: Boolean(Number(row.is_featured)),
    rejection_reason: row.rejection_reason,
    created_at: row.created_at,
    published_at: row.published_at,
    updated_at: row.updated_at,
    author: {
      id: row.user_id,
      username: row.author_username,
      full_name: row.author_full_name,
      avatar_url: row.author_avatar_url,
    },
    vote_count: Number(row.vote_count),
    comment_count: Number(row.comment_count),
    has_voted: Boolean(Number(row.has_voted)),
  };
}

/** Load the core idea record or throw 404. */
export async function findIdeaById(ideaId: number): Promise<IdeaRow> {
  const ideas = await queryRows<IdeaRow>('SELECT * FROM ideas WHERE id = ?', [ideaId]);

  if (ideas.length === 0) {
    throw new AppError(404, 'Idea not found.');
  }

  return ideas[0];
}

/** Load one idea with author, counts and the viewer's vote state. */
export async function findIdeaWithDetails(
  ideaId: number,
  viewerUserId: number
): Promise<IdeaWithDetails | null> {
  const rows = await queryRows<IdeaWithDetails>(`${IDEA_SELECT} WHERE i.id = ?`, [
    viewerUserId,
    ideaId,
  ]);

  return rows[0] ?? null;
}
