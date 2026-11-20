import { useAuth } from './auth/AuthContext.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import LoginScreen from './components/LoginScreen.jsx';
import ErrorScreen from './components/ErrorScreen.jsx';
import AppShell from './components/AppShell.jsx';

// Single gate from auth status to UI. Routing comes later (ideas phase).
export default function App() {
  const { status } = useAuth();

  switch (status) {
    case 'CHECKING':
      return <LoadingScreen />;
    case 'LOGGED_OUT':
      return <LoginScreen />;
    case 'LOGGED_IN':
      return <AppShell />;
    case 'ERROR':
      return <ErrorScreen />;
    default:
      return <LoadingScreen />;
  }
}
