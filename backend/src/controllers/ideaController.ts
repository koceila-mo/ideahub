import { Request, Response } from 'express';
import { executeSql, queryRows } from '../config/database';
import {
  findIdeaById,
  findIdeaWithDetails,
  formatIdea,
  IDEA_SELECT,
} from '../services/ideaService';
import { IdeaWithDetails } from '../types/models';
import { AppError } from '../utils/AppError';
import { parseIntInRange, parseId, requireString } from '../utils/validation';

/**
 * GET /api/ideas - public feed of approved ideas.
 * Query: search, category, sort=recent|popular, page, limit.
 * Featured ideas always appear first.
 */
export async function listPublicIdeas(req: Request, res: Response): Promise<void> {
  const viewerUserId = req.user?.id ?? 0;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const sort = req.query.sort === 'popular' ? 'popular' : 'recent';
  const page = parseIntInRange(req.query.page, 1, 1, 1000000);
  const limit = parseIntInRange(req.query.limit, 10, 1, 50);
  const offset = (page - 1) * limit;

  const whereParts = ["i.status = 'approved'"];
  const whereParams: unknown[] = [];

  if (search) {
    whereParts.push('(i.title LIKE ? OR i.description LIKE ?)');
    whereParams.push(`%${search}%`, `%${search}%`);
  }

  if (category) {
    whereParts.push('i.category = ?');
    whereParams.push(category);
  }

  const whereSql = `WHERE ${whereParts.join(' AND ')}`;

  const orderSql =
    sort === 'popular'
      ? 'ORDER BY i.is_featured DESC, vote_count DESC, comment_count DESC, i.published_at DESC, i.id DESC'
      : 'ORDER BY i.is_featured DESC, i.published_at DESC, i.id DESC';

  // LIMIT and OFFSET are safe to inline because they are validated positive integers.
  const rows = await queryRows<IdeaWithDetails>(
    `${IDEA_SELECT} ${whereSql} ${orderSql} LIMIT ${limit} OFFSET ${offset}`,
    [viewerUserId, ...whereParams]
  );

  const countRows = await queryRows<{ total: number | string }>(
    `SELECT COUNT(*) AS total FROM ideas i ${whereSql}`,
    whereParams
  );

  const total = Number(countRows[0].total);

  res.json({
    ideas: rows.map(formatIdea),
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit),
    },
  });
}

/**
 * GET /api/ideas/:id - full idea details.
 * Approved ideas are public. Other statuses are only visible to the author and admins.
 */
export async function getIdeaById(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const viewerUserId = req.user?.id ?? 0;
  const idea = await findIdeaWithDetails(ideaId, viewerUserId);

  if (!idea) {
    throw new AppError(404, 'Idea not found.');
  }

  const isPublic = idea.status === 'approved';
  const isAuthor = req.user?.id === idea.user_id;
  const isAdmin = req.user?.role === 'admin';

  if (!isPublic && !isAuthor && !isAdmin) {
    throw new AppError(404, 'Idea not found.');
  }

  res.json({ idea: formatIdea(idea) });
}

/** GET /api/ideas/mine - all ideas submitted by the logged-in member. */
export async function listMyIdeas(req: Request, res: Response): Promise<void> {
  const viewerUserId = req.user!.id;

  const rows = await queryRows<IdeaWithDetails>(
    `${IDEA_SELECT} WHERE i.user_id = ? ORDER BY i.created_at DESC, i.id DESC`,
    [viewerUserId, viewerUserId]
  );

  res.json({ ideas: rows.map(formatIdea) });
}

/** POST /api/ideas - submit a new idea. It always starts as pending (BR03). */
export async function createIdea(req: Request, res: Response): Promise<void> {
  const title = requireString(req.body.title, 'Title', 150);
  const description = requireString(req.body.description, 'Description', 5000);
  const category = requireString(req.body.category, 'Category', 50);

  const result = await executeSql(
    `INSERT INTO ideas (user_id, title, description, category, status, is_featured)
     VALUES (?, ?, ?, ?, 'pending', 0)`,
    [req.user!.id, title, description, category]
  );

  const idea = await findIdeaWithDetails(result.insertId, req.user!.id);

  res.status(201).json({
    message: 'Idea submitted and waiting for admin review.',
    idea: formatIdea(idea!),
  });
}

/**
 * PUT /api/ideas/:id - edit an idea (author or admin).
 * Editing a rejected idea resubmits it as pending (BR13).
 * Editing an approved idea returns it to pending and removes it from the feed (BR14).
 */
export async function updateIdea(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const idea = await findIdeaById(ideaId);

  const isAuthor = idea.user_id === req.user!.id;
  const isAdmin = req.user!.role === 'admin';

  if (!isAuthor && !isAdmin) {
    throw new AppError(403, 'You can only edit your own ideas.');
  }

  if (idea.status === 'archived') {
    throw new AppError(400, 'Archived ideas cannot be edited.');
  }

  const newTitle =
    req.body.title === undefined ? idea.title : requireString(req.body.title, 'Title', 150);
  const newDescription =
    req.body.description === undefined
      ? idea.description
      : requireString(req.body.description, 'Description', 5000);
  const newCategory =
    req.body.category === undefined
      ? idea.category
      : requireString(req.body.category, 'Category', 50);

  // BR13 and BR14: pending stays pending; edited rejected/approved ideas go back to pending.
  let nextPublishedAt = idea.published_at;
  let nextIsFeatured = idea.is_featured;

  if (idea.status === 'approved' || idea.status === 'rejected') {
    nextPublishedAt = null;
    nextIsFeatured = 0;
  }

  await executeSql(
    `UPDATE ideas
     SET title = ?, description = ?, category = ?, status = 'pending',
         rejection_reason = NULL, is_featured = ?, published_at = ?
     WHERE id = ?`,
    [
      newTitle,
      newDescription,
      newCategory,
      nextIsFeatured,
      nextPublishedAt,
      idea.id,
    ]
  );

  const updatedIdea = await findIdeaWithDetails(idea.id, req.user!.id);

  res.json({
    message: 'Idea updated and sent for review.',
    idea: formatIdea(updatedIdea!),
  });
}

/** DELETE /api/ideas/:id - withdraw/delete an idea (author or admin). */
export async function deleteIdea(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const idea = await findIdeaById(ideaId);

  const isAuthor = idea.user_id === req.user!.id;
  const isAdmin = req.user!.role === 'admin';

  if (!isAuthor && !isAdmin) {
    throw new AppError(403, 'You can only delete your own ideas.');
  }

  await executeSql('DELETE FROM ideas WHERE id = ?', [idea.id]);

  res.json({ message: 'Idea deleted successfully.' });
}

async function countVotes(ideaId: number): Promise<number> {
  const rows = await queryRows<{ total: number | string }>(
    'SELECT COUNT(*) AS total FROM votes WHERE idea_id = ?',
    [ideaId]
  );
  return Number(rows[0].total);
}

/** POST /api/ideas/:id/vote - upvote an approved idea once (BR05, BR06, BR15). */
export async function voteForIdea(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const idea = await findIdeaById(ideaId);

  if (idea.status === 'archived') {
    throw new AppError(400, 'Archived ideas cannot receive new votes.');
  }

  if (idea.status !== 'approved') {
    throw new AppError(400, 'Only approved ideas can be voted on.');
  }

  const existingVotes = await queryRows<{ id: number }>(
    'SELECT id FROM votes WHERE user_id = ? AND idea_id = ? LIMIT 1',
    [req.user!.id, idea.id]
  );

  if (existingVotes.length > 0) {
    throw new AppError(409, 'You have already voted for this idea.');
  }

  await executeSql('INSERT INTO votes (user_id, idea_id) VALUES (?, ?)', [
    req.user!.id,
    idea.id,
  ]);

  res.status(201).json({
    message: 'Vote added.',
    has_voted: true,
    vote_count: await countVotes(idea.id),
  });
}

/** DELETE /api/ideas/:id/vote - withdraw the logged-in user's vote (BR07). */
export async function removeVoteFromIdea(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const idea = await findIdeaById(ideaId);

  const result = await executeSql('DELETE FROM votes WHERE user_id = ? AND idea_id = ?', [
    req.user!.id,
    idea.id,
  ]);

  if (result.affectedRows === 0) {
    throw new AppError(404, 'You have not voted for this idea.');
  }

  res.json({
    message: 'Vote removed.',
    has_voted: false,
    vote_count: await countVotes(idea.id),
  });
}
