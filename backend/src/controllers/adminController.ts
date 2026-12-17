import { Request, Response } from 'express';
import { executeSql, queryRows } from '../config/database';
import {
  findIdeaById,
  findIdeaWithDetails,
  formatIdea,
  IDEA_SELECT,
} from '../services/ideaService';
import { IdeaStatus, IdeaWithDetails } from '../types/models';
import { AppError } from '../utils/AppError';
import { parseId, requireString } from '../utils/validation';

const VALID_STATUSES: IdeaStatus[] = ['pending', 'approved', 'rejected', 'archived'];

/**
 * GET /api/admin/ideas - review submissions.
 * Optional query: status=pending|approved|rejected|archived
 */
export async function listAllIdeas(req: Request, res: Response): Promise<void> {
  const statusQuery = typeof req.query.status === 'string' ? req.query.status : '';
  const viewerUserId = req.user!.id;
  let rows: IdeaWithDetails[];

  if (statusQuery) {
    if (!VALID_STATUSES.includes(statusQuery as IdeaStatus)) {
      throw new AppError(400, 'Status must be pending, approved, rejected or archived.');
    }

    rows = await queryRows<IdeaWithDetails>(
      `${IDEA_SELECT} WHERE i.status = ? ORDER BY i.created_at DESC, i.id DESC`,
      [viewerUserId, statusQuery]
    );
  } else {
    rows = await queryRows<IdeaWithDetails>(
      `${IDEA_SELECT} ORDER BY i.created_at DESC, i.id DESC`,
      [viewerUserId]
    );
  }

  res.json({ ideas: rows.map(formatIdea) });
}

/** PATCH /api/admin/ideas/:id/approve - approve a pending or rejected idea. */
export async function approveIdea(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const idea = await findIdeaById(ideaId);

  if (idea.status === 'archived') {
    throw new AppError(400, 'Archived ideas cannot be approved.');
  }

  if (idea.status === 'approved') {
    const currentIdea = await findIdeaWithDetails(idea.id, req.user!.id);
    res.json({ message: 'Idea is already approved.', idea: formatIdea(currentIdea!) });
    return;
  }

  await executeSql(
    `UPDATE ideas
     SET status = 'approved', rejection_reason = NULL,
         is_featured = 0, published_at = NOW()
     WHERE id = ?`,
    [idea.id]
  );

  const updatedIdea = await findIdeaWithDetails(idea.id, req.user!.id);

  res.json({
    message: 'Idea approved and published.',
    idea: formatIdea(updatedIdea!),
  });
}

/** PATCH /api/admin/ideas/:id/reject - reject an idea with a required reason (BR09, BR12). */
export async function rejectIdea(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const idea = await findIdeaById(ideaId);
  const rejectionReason = requireString(req.body.rejection_reason, 'Rejection reason', 500);

  if (idea.status === 'archived') {
    throw new AppError(400, 'Archived ideas cannot be rejected.');
  }

  await executeSql(
    `UPDATE ideas
     SET status = 'rejected', rejection_reason = ?, is_featured = 0, published_at = NULL
     WHERE id = ?`,
    [rejectionReason, idea.id]
  );

  const updatedIdea = await findIdeaWithDetails(idea.id, req.user!.id);

  res.json({
    message: 'Idea rejected.',
    idea: formatIdea(updatedIdea!),
  });
}

/** PATCH /api/admin/ideas/:id/feature - pin or unpin an approved idea (BR10). */
export async function featureIdea(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const idea = await findIdeaById(ideaId);

  if (typeof req.body.is_featured !== 'boolean') {
    throw new AppError(400, 'is_featured must be true or false.');
  }

  if (idea.status !== 'approved') {
    throw new AppError(400, 'Only approved ideas can be featured.');
  }

  await executeSql('UPDATE ideas SET is_featured = ? WHERE id = ?', [
    req.body.is_featured ? 1 : 0,
    idea.id,
  ]);

  const updatedIdea = await findIdeaWithDetails(idea.id, req.user!.id);

  res.json({
    message: req.body.is_featured ? 'Idea pinned as featured.' : 'Idea unpinned.',
    idea: formatIdea(updatedIdea!),
  });
}

/** PATCH /api/admin/ideas/:id/archive - remove an idea from public visibility. */
export async function archiveIdea(req: Request, res: Response): Promise<void> {
  const ideaId = parseId(req.params.id, 'idea id');
  const idea = await findIdeaById(ideaId);

  await executeSql("UPDATE ideas SET status = 'archived', is_featured = 0 WHERE id = ?", [
    idea.id,
  ]);

  const updatedIdea = await findIdeaWithDetails(idea.id, req.user!.id);

  res.json({
    message: 'Idea archived.',
    idea: formatIdea(updatedIdea!),
  });
}
