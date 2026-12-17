import { Router } from 'express';
import { changePassword, getProfile, updateProfile } from '../controllers/profileController';
import { requireAuth } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

export const profileRoutes = Router();

profileRoutes.use(requireAuth);
profileRoutes.get('/', asyncHandler(getProfile));
profileRoutes.put('/', asyncHandler(updateProfile));
profileRoutes.put('/password', asyncHandler(changePassword));
