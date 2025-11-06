import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { MessageSquare } from 'lucide-react';
import Chat from './Chat';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const [showChat, setShowChat] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/login');
    }
  }, [user, isLoading, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (isLoading) {
    return <div className="loading">Loading...</div>;
  }

  if (!user) {
    return null;
  }

  return (
    <div className="layout">
      <header className="header">
        <div className="header-left">
          <h1 className="logo">SaaS Dashboard</h1>
        </div>
        <div className="header-right">
          <button 
            className="chat-btn"
            onClick={() => setShowChat(true)}
            title="Open Chat"
          >
            <MessageSquare size={20} />
            <span>Chat</span>
          </button>
          <div className="user-details">
            <span className="user-name">{user.display_name || user.name || 'User'}</span>
            <span className="user-email">{user.email}</span>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <div className="main-content">
        <aside className="sidebar">
          <nav className="nav">
            <Link to="/dashboard" className="nav-link">
              Dashboard
            </Link>
          </nav>
        </aside>

        <main className="content">
          {children}
        </main>
      </div>

      <Chat isOpen={showChat} onClose={() => setShowChat(false)} />
    </div>
  );
};

export default Layout; 