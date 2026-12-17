import { Route, Routes } from 'react-router-dom';
import { AdminRoute } from './components/AdminRoute';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminPage } from './pages/AdminPage';
import { FeedPage } from './pages/FeedPage';
import { IdeaDetailsPage } from './pages/IdeaDetailsPage';
import { IdeaFormPage } from './pages/IdeaFormPage';
import { LoginPage } from './pages/LoginPage';
import { MyIdeasPage } from './pages/MyIdeasPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<FeedPage />} />
        <Route path="/ideas/:id" element={<IdeaDetailsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-ideas"
          element={
            <ProtectedRoute>
              <MyIdeasPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ideas/new"
          element={
            <ProtectedRoute>
              <IdeaFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ideas/:id/edit"
          element={
            <ProtectedRoute>
              <IdeaFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
