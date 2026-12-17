import type { IdeaStatus } from './types';

export const CATEGORIES = ['Event', 'Workshop', 'Project', 'Improvement', 'Other'];

// Limits match the validation rules in the backend.
export const MAX_TITLE_LENGTH = 150;
export const MAX_DESCRIPTION_LENGTH = 5000;
export const MAX_COMMENT_LENGTH = 1000;
export const MAX_BIO_LENGTH = 1000;
export const MAX_REJECTION_REASON_LENGTH = 500;
export const MAX_FULL_NAME_LENGTH = 100;
export const MAX_AVATAR_URL_LENGTH = 500;
export const MAX_PASSWORD_LENGTH = 100;

// How many characters to show before the "Read more" button appears.
export const CARD_DESCRIPTION_PREVIEW_LENGTH = 220;
export const DETAILS_DESCRIPTION_PREVIEW_LENGTH = 800;

export const STATUS_LABELS: Record<IdeaStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  archived: 'Archived',
};

/** Format an ISO date as a short readable date. */
export function formatDate(value: string | null): string {
  if (!value) {
    return '—';
  }

  return new Date(value).toLocaleDateString();
}
