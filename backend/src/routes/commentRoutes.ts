import { Router } from 'express';
import { deleteComment, updateComment } from '../controllers/commentController';
import { requireAuth } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

export const commentRoutes = Router();

commentRoutes.use(requireAuth);
commentRoutes.put('/:id', asyncHandler(updateComment));
commentRoutes.delete('/:id', asyncHandler(deleteComment));
