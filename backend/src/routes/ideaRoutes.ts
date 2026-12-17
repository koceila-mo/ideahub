import { Router } from 'express';
import {
  createIdea,
  deleteIdea,
  getIdeaById,
  listMyIdeas,
  listPublicIdeas,
  removeVoteFromIdea,
  updateIdea,
  voteForIdea,
} from '../controllers/ideaController';
import {
  createComment,
  listComments,
} from '../controllers/commentController';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

export const ideaRoutes = Router();

// Public feed and details (login optional, used to show whether the viewer voted).
ideaRoutes.get('/', optionalAuth, asyncHandler(listPublicIdeas));

// "/mine" must be registered before "/:id" so it is not treated as an ID.
ideaRoutes.get('/mine', requireAuth, asyncHandler(listMyIdeas));

ideaRoutes.get('/:id', optionalAuth, asyncHandler(getIdeaById));
ideaRoutes.post('/', requireAuth, asyncHandler(createIdea));
ideaRoutes.put('/:id', requireAuth, asyncHandler(updateIdea));
ideaRoutes.delete('/:id', requireAuth, asyncHandler(deleteIdea));

// Voting
ideaRoutes.post('/:id/vote', requireAuth, asyncHandler(voteForIdea));
ideaRoutes.delete('/:id/vote', requireAuth, asyncHandler(removeVoteFromIdea));

// Discussions
ideaRoutes.get('/:id/comments', optionalAuth, asyncHandler(listComments));
ideaRoutes.post('/:id/comments', requireAuth, asyncHandler(createComment));
