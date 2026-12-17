import type { Comment, FeedResponse, Idea, IdeaStatus, User } from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

/**
 * Small fetch wrapper used by every API function below.
 * It adds the login token and turns backend errors into normal Error objects.
 */
async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data && data.error ? data.error : 'Something went wrong.';
    throw new Error(message);
  }

  return data as T;
}

// ---------- Accounts ----------

interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/login', 'POST', { email, password });
}

export function register(
  username: string,
  email: string,
  password: string,
  fullName?: string
): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/register', 'POST', {
    username,
    email,
    password,
    full_name: fullName,
  });
}

export function getMe(): Promise<{ user: User }> {
  return request<{ user: User }>('/auth/me');
}

export function updateProfile(input: {
  username: string;
  email: string;
  full_name: string;
  bio: string;
  avatar_url: string;
}): Promise<{ message: string; user: User }> {
  return request<{ message: string; user: User }>('/profile', 'PUT', input);
}

export function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ message: string }> {
  return request<{ message: string }>('/profile/password', 'PUT', {
    current_password: currentPassword,
    new_password: newPassword,
  });
}

// ---------- Ideas ----------

interface IdeaListResponse {
  ideas: Idea[];
}

interface SingleIdeaResponse {
  message: string;
  idea: Idea;
}

export function getIdeas(query: {
  search?: string;
  category?: string;
  sort?: string;
  page?: number;
  limit?: number;
}): Promise<FeedResponse> {
  const params = new URLSearchParams();

  if (query.search) params.set('search', query.search);
  if (query.category) params.set('category', query.category);
  if (query.sort) params.set('sort', query.sort);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));

  const queryString = params.toString();

  return request<FeedResponse>(`/ideas${queryString ? `?${queryString}` : ''}`);
}

export function getIdea(id: number): Promise<{ idea: Idea }> {
  return request<{ idea: Idea }>(`/ideas/${id}`);
}

export function getMyIdeas(): Promise<IdeaListResponse> {
  return request<IdeaListResponse>('/ideas/mine');
}

export function createIdea(input: {
  title: string;
  description: string;
  category: string;
}): Promise<SingleIdeaResponse> {
  return request<SingleIdeaResponse>('/ideas', 'POST', input);
}

export function updateIdea(
  id: number,
  input: { title: string; description: string; category: string }
): Promise<SingleIdeaResponse> {
  return request<SingleIdeaResponse>(`/ideas/${id}`, 'PUT', input);
}

export function deleteIdea(id: number): Promise<{ message: string }> {
  return request<{ message: string }>(`/ideas/${id}`, 'DELETE');
}

interface VoteResponse {
  message: string;
  has_voted: boolean;
  vote_count: number;
}

export function voteIdea(id: number): Promise<VoteResponse> {
  return request<VoteResponse>(`/ideas/${id}/vote`, 'POST');
}

export function unvoteIdea(id: number): Promise<VoteResponse> {
  return request<VoteResponse>(`/ideas/${id}/vote`, 'DELETE');
}

// ---------- Comments ----------

export function getComments(ideaId: number): Promise<{ comments: Comment[] }> {
  return request<{ comments: Comment[] }>(`/ideas/${ideaId}/comments`);
}

export function addComment(
  ideaId: number,
  content: string
): Promise<{ message: string; comment: Comment }> {
  return request<{ message: string; comment: Comment }>(
    `/ideas/${ideaId}/comments`,
    'POST',
    { content }
  );
}

export function deleteComment(commentId: number): Promise<{ message: string }> {
  return request<{ message: string }>(`/comments/${commentId}`, 'DELETE');
}

// ---------- Admin ----------

export function getAdminIdeas(status?: IdeaStatus | ''): Promise<IdeaListResponse> {
  const queryString = status ? `?status=${status}` : '';
  return request<IdeaListResponse>(`/admin/ideas${queryString}`);
}

export function approveIdea(id: number): Promise<SingleIdeaResponse> {
  return request<SingleIdeaResponse>(`/admin/ideas/${id}/approve`, 'PATCH');
}

export function rejectIdea(id: number, reason: string): Promise<SingleIdeaResponse> {
  return request<SingleIdeaResponse>(`/admin/ideas/${id}/reject`, 'PATCH', {
    rejection_reason: reason,
  });
}

export function featureIdea(id: number, isFeatured: boolean): Promise<SingleIdeaResponse> {
  return request<SingleIdeaResponse>(`/admin/ideas/${id}/feature`, 'PATCH', {
    is_featured: isFeatured,
  });
}

export function archiveIdea(id: number): Promise<SingleIdeaResponse> {
  return request<SingleIdeaResponse>(`/admin/ideas/${id}/archive`, 'PATCH');
}
