import { useEffect, useState, type FormEvent } from 'react';
import { changePassword, getMe, updateProfile } from '../api';
import { useAuth } from '../AuthContext';
import {
  MAX_AVATAR_URL_LENGTH,
  MAX_BIO_LENGTH,
  MAX_FULL_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
} from '../constants';
import type { User } from '../types';

export function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url ?? '');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await getMe();
        showUser(data.user);
        updateUser(data.user);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'Could not load your profile.');
      }
    }

    loadProfile();
  }, []);

  function showUser(profile: User) {
    setUsername(profile.username);
    setEmail(profile.email);
    setFullName(profile.full_name ?? '');
    setBio(profile.bio ?? '');
    setAvatarUrl(profile.avatar_url ?? '');
  }

  async function handleProfileSubmit(event: FormEvent) {
    event.preventDefault();
    setSavingProfile(true);
    setError('');
    setMessage('');

    try {
      const data = await updateProfile({
        username,
        email,
        full_name: fullName,
        bio,
        avatar_url: avatarUrl,
      });

      showUser(data.user);
      updateUser(data.user);
      setMessage('Profile updated successfully.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not update your profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent) {
    event.preventDefault();
    setSavingPassword(true);
    setError('');
    setMessage('');

    try {
      const data = await changePassword(currentPassword, newPassword);
      setMessage(data.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not change your password.');
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <section className="narrow-page">
      <h1>My profile</h1>

      {error && <p className="alert error">{error}</p>}
      {message && <p className="alert success">{message}</p>}

      {user?.avatar_url && (
        <img className="avatar-preview" src={user.avatar_url} alt={`${user.username} avatar`} />
      )}

      <h2>Account details</h2>

      <form className="form" onSubmit={handleProfileSubmit}>
        <label htmlFor="username">Username</label>
        <input
          id="username"
          type="text"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          minLength={3}
          maxLength={30}
          required
        />

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          maxLength={255}
          required
        />

        <label htmlFor="fullName">Full name</label>
        <input
          id="fullName"
          type="text"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          maxLength={MAX_FULL_NAME_LENGTH}
        />

        <label htmlFor="bio">Biography</label>
        <textarea
          id="bio"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          placeholder="Tell the community a little about yourself."
          maxLength={MAX_BIO_LENGTH}
        />
        <p className="char-count">
          {bio.length}/{MAX_BIO_LENGTH} characters
        </p>

        <label htmlFor="avatarUrl">Profile picture URL</label>
        <input
          id="avatarUrl"
          type="url"
          value={avatarUrl}
          onChange={(event) => setAvatarUrl(event.target.value)}
          placeholder="https://example.com/photo.jpg"
          maxLength={MAX_AVATAR_URL_LENGTH}
        />

        <button type="submit" className="button" disabled={savingProfile}>
          {savingProfile ? 'Saving...' : 'Save profile'}
        </button>
      </form>

      <h2>Change password</h2>

      <form className="form" onSubmit={handlePasswordSubmit}>
        <label htmlFor="currentPassword">Current password</label>
        <input
          id="currentPassword"
          type="password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          maxLength={MAX_PASSWORD_LENGTH}
          required
        />

        <label htmlFor="newPassword">New password (at least 8 characters)</label>
        <input
          id="newPassword"
          type="password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          minLength={8}
          maxLength={MAX_PASSWORD_LENGTH}
          required
        />

        <button type="submit" className="button" disabled={savingPassword}>
          {savingPassword ? 'Changing...' : 'Change password'}
        </button>
      </form>
    </section>
  );
}
