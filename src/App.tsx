import { Navigate, Route, Routes } from 'react-router-dom';
import { useStore } from './store';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Explore from './pages/Explore';
import Dashboard from './pages/Dashboard';
import Portfolio from './pages/Portfolio';
import ProjectBuilder from './pages/ProjectBuilder';
import Settings from './pages/Settings';

export default function App() {
  const { session } = useStore();
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={session ? <Navigate to="/dashboard" replace /> : <Auth mode="login" />} />
      <Route path="/signup" element={session ? <Navigate to="/dashboard" replace /> : <Auth mode="signup" />} />
      <Route path="/explore" element={<Explore />} />
      <Route path="/dashboard" element={session ? <Dashboard /> : <Navigate to="/login" replace />} />
      <Route path="/dashboard/project/:id" element={session ? <ProjectBuilder /> : <Navigate to="/login" replace />} />
      <Route path="/dashboard/settings" element={session ? <Settings /> : <Navigate to="/login" replace />} />
      <Route path="/:username" element={<Portfolio />} />
    </Routes>
  );
}
