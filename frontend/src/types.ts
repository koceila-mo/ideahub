export type UserRole = 'member' | 'admin';
export type IdeaStatus = 'pending' | 'approved' | 'rejected' | 'archived';

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
}

export interface IdeaAuthor {
  id: number;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
}

export interface Idea {
  id: number;
  user_id: number;
  title: string;
  description: string;
  category: string;
  status: IdeaStatus;
  is_featured: boolean;
  rejection_reason: string | null;
  created_at: string;
  published_at: string | null;
  updated_at: string;
  author: IdeaAuthor;
  vote_count: number;
  comment_count: number;
  has_voted: boolean;
}

export interface Comment {
  id: number;
  idea_id: number;
  user_id: number;
  content: string;
  created_at: string;
  updated_at: string;
  author: IdeaAuthor;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface FeedResponse {
  ideas: Idea[];
  pagination: Pagination;
}
