import { Router } from 'express';
import {
  approveIdea,
  archiveIdea,
  featureIdea,
  listAllIdeas,
  rejectIdea,
} from '../controllers/adminController';
import { requireAdmin, requireAuth } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

export const adminRoutes = Router();

// Every admin route requires a logged-in administrator.
adminRoutes.use(requireAuth, requireAdmin);

adminRoutes.get('/ideas', asyncHandler(listAllIdeas));
adminRoutes.patch('/ideas/:id/approve', asyncHandler(approveIdea));
adminRoutes.patch('/ideas/:id/reject', asyncHandler(rejectIdea));
adminRoutes.patch('/ideas/:id/feature', asyncHandler(featureIdea));
adminRoutes.patch('/ideas/:id/archive', asyncHandler(archiveIdea));
