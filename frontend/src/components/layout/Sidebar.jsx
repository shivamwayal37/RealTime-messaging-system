import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const Sidebar = ({ user }) => {
  const { logout } = useAuth();
  const location = useLocation();

  const navItemClass = (isActive) => 
    `flex items-center px-4 py-3 text-gray-700 hover:bg-indigo-50 rounded-md transition-colors ${
      isActive ? 'bg-indigo-50 text-indigo-600 font-medium' : ''
    }`;

  return (
    <aside className="w-64 bg-white shadow-md h-[calc(100vh-4rem)] fixed left-0 top-16 overflow-y-auto">
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xl font-bold">
            {user?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h3 className="font-medium text-gray-900">{user?.username || 'User'}</h3>
            <p className="text-sm text-gray-500 truncate max-w-[180px]">{user?.email || ''}</p>
          </div>
        </div>
      </div>
      
      <nav className="p-4 space-y-1">
        <NavLink 
          to="/" 
          className={({ isActive }) => navItemClass(isActive)}
          end
        >
          <span className="mr-3 text-lg">💬</span>
          <span>Chats</span>
        </NavLink>
        
        <NavLink 
          to="/profile" 
          className={({ isActive }) => navItemClass(isActive)}
        >
          <span className="mr-3 text-lg">👤</span>
          <span>Profile</span>
        </NavLink>
        
        <button 
          onClick={logout}
          className="w-full flex items-center px-4 py-3 text-left text-gray-700 hover:bg-red-50 hover:text-red-600 rounded-md transition-colors"
        >
          <span className="mr-3 text-lg">🚪</span>
          <span>Logout</span>
        </button>
      </nav>
    </aside>
  );
};

export default Sidebar;
