import { Request, Response } from 'express';
import { executeSql, queryRows } from '../config/database';
import { CommentRow, CommentWithAuthor, IdeaRow } from '../types/models';
import { AppError } from '../utils/AppError';
import { parseId, requireString } from '../utils/validation';

const COMMENT_SELECT = `
  SELECT
    c.id,
    c.idea_id,
    c.user_id,
    c.content,
    c.created_at,
    c.updated_at,
    u.username AS author_username,
    u.full_name AS author_full_name,
    u.avatar_url AS author_avatar_url
  FROM comments c
  JOIN users u ON u.id = c.user_id
`;

function formatComment(row: CommentWithAuthor) {
  return {
    id: row.id,
    idea_id: row.idea_id,
    user_id: row.user_id,
    content: row.content,
    created_at: row.created_at,
    updated_at: row.updated_at,
    author: {
      id: row.user_id,
      username: row.author_username,
      full_name: row.author_full_name,
      avatar_url: row.author_avatar_url,
    },
  };
}

async function findIdeaById(ideaId: number): Promise<IdeaRow> {
  const ideas = await queryRows<IdeaRow>('SELECT * FROM ideas WHERE id = ?', [ideaId]);

  if (ideas.length === 0) {
    throw new AppError(404, 'Idea not found.');
  }

  return ideas[0];
}

async function findCommentById(commentId: number): Promise<CommentRow> {
  const comments = await queryRows<CommentRow>('SELECT * FROM comments WHERE id = ?', [commentId]);

  if (comments.length === 0) {
    throw new AppError(404, 'Comment not found.');
  }

  return comments[0];
}

async function findCommentWithAuthor(commentId: number): Promise<CommentWithAuthor | null> {
  const rows = await queryRows<CommentWithAuthor>(`${COMMENT_SELECT} WHERE c.id = ?`, [commentId]);
  return rows[0] ?? null;
}

/**
 * GET /api/ideas/:id/comments - discussion for an idea.
 * Public for approved ideas; hidden ideas are visible only to the author and admins.
 */
export async function listComments(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const idea = await findIdeaById(ideaId);

  const isPublic = idea.status === 'approved';
  const isAuthor = req.user?.id === idea.user_id;
  const isAdmin = req.user?.role === 'admin';

  if (!isPublic && !isAuthor && !isAdmin) {
    throw new AppError(404, 'Idea not found.');
  }

  const rows = await queryRows<CommentWithAuthor>(
    `${COMMENT_SELECT} WHERE c.idea_id = ? ORDER BY c.created_at ASC, c.id ASC`,
    [idea.id]
  );

  res.json({ comments: rows.map(formatComment) });
}

/** POST /api/ideas/:id/comments - add a comment to an approved idea (BR05, BR15). */
export async function createComment(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const idea = await findIdeaById(ideaId);
  const content = requireString(req.body.content, 'Comment', 1000);

  if (idea.status === 'archived') {
    throw new AppError(400, 'Archived ideas cannot receive new comments.');
  }

  if (idea.status !== 'approved') {
    throw new AppError(400, 'You can only comment on approved ideas.');
  }

  const result = await executeSql(
    'INSERT INTO comments (user_id, idea_id, content) VALUES (?, ?, ?)',
    [req.user!.id, idea.id, content]
  );

  const comment = await findCommentWithAuthor(result.insertId);

  res.status(201).json({
    message: 'Comment added.',
    comment: formatComment(comment!),
  });
}

/** PUT /api/comments/:id - edit a comment (author or admin, BR08). */
export async function updateComment(req: Request, res: Response): Promise<void> {
  const commentId = parseId(req.params.id, 'comment id');
  const comment = await findCommentById(commentId);
  const content = requireString(req.body.content, 'Comment', 1000);

  const isAuthor = comment.user_id === req.user!.id;
  const isAdmin = req.user!.role === 'admin';

  if (!isAuthor && !isAdmin) {
    throw new AppError(403, 'You can only edit your own comments.');
  }

  await executeSql('UPDATE comments SET content = ? WHERE id = ?', [content, comment.id]);

  const updatedComment = await findCommentWithAuthor(comment.id);

  res.json({
    message: 'Comment updated.',
    comment: formatComment(updatedComment!),
  });
}

/** DELETE /api/comments/:id - delete a comment (author or admin, BR08). */
export async function deleteComment(req: Request, res: Response): Promise<void> {
  const commentId = parseId(req.params.id, 'comment id');
  const comment = await findCommentById(commentId);

  const isAuthor = comment.user_id === req.user!.id;
  const isAdmin = req.user!.role === 'admin';

  if (!isAuthor && !isAdmin) {
    throw new AppError(403, 'You can only delete your own comments.');
  }

  await executeSql('DELETE FROM comments WHERE id = ?', [comment.id]);

  res.json({ message: 'Comment deleted.' });
}
