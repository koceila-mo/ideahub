import { RowDataPacket } from 'mysql2';

export type UserRole = 'member' | 'admin';
export type IdeaStatus = 'pending' | 'approved' | 'rejected' | 'archived';

export interface AuthUser {
  id: number;
  role: UserRole;
}

export interface UserRow extends RowDataPacket {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: Date;
}

export interface PublicUser {
  id: number;
  username: string;
  email: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: Date;
}

export interface IdeaRow extends RowDataPacket {
  id: number;
  user_id: number;
  title: string;
  description: string;
  category: string;
  status: IdeaStatus;
  is_featured: number;
  rejection_reason: string | null;
  created_at: Date;
  published_at: Date | null;
  updated_at: Date;
}

export interface IdeaWithDetails extends RowDataPacket {
  id: number;
  user_id: number;
  title: string;
  description: string;
  category: string;
  status: IdeaStatus;
  is_featured: number;
  rejection_reason: string | null;
  created_at: Date;
  published_at: Date | null;
  updated_at: Date;
  author_username: string;
  author_full_name: string | null;
  author_avatar_url: string | null;
  vote_count: number | string;
  comment_count: number | string;
  has_voted: number | string;
}

export interface CommentRow extends RowDataPacket {
  id: number;
  user_id: number;
  idea_id: number;
  content: string;
  created_at: Date;
  updated_at: Date;
}

export interface CommentWithAuthor extends RowDataPacket {
  id: number;
  idea_id: number;
  user_id: number;
  content: string;
  created_at: Date;
  updated_at: Date;
  author_username: string;
  author_full_name: string | null;
  author_avatar_url: string | null;
}
