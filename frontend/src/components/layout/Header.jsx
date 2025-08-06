import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-indigo-600 text-white shadow-md z-50">
      <div className="container mx-auto h-full px-4 flex justify-between items-center">
        <Link to="/" className="text-xl font-bold hover:text-indigo-200 transition-colors">
          Chat App
        </Link>
        <nav className="flex items-center space-x-4">
          {user ? (
            <>
              <span className="hidden md:inline text-sm text-indigo-100">
                Welcome, {user.username || user.email}
              </span>
              <button 
                onClick={handleLogout}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-md transition-colors"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link 
                to="/login" 
                className="px-4 py-2 border border-white hover:bg-white hover:text-indigo-600 text-sm font-medium rounded-md transition-colors"
              >
                Login
              </Link>
              <Link 
                to="/register" 
                className="px-4 py-2 bg-white text-indigo-600 hover:bg-indigo-50 text-sm font-medium rounded-md transition-colors"
              >
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
