import React, { useState, useEffect, useRef } from 'react';
import { useChat } from '../contexts/ChatContext';
import { useAuth } from '../contexts/AuthContext';
import { MessageSquare, Users, X, Send } from 'lucide-react';

interface ChatProps {
  isOpen: boolean;
  onClose: () => void;
}

const Chat: React.FC<ChatProps> = ({ isOpen, onClose }) => {
  const {
    messages,
    onlineUsers,
    activeChat,
    setActiveChat,
    sendMessage,
    getChatHistory,
    unreadCounts,
    isConnected,
    loadOnlineUsers,
    loadingHistory,
    loadingUsers
  } = useChat();
  
  const { user: currentUser } = useAuth();
  const [messageInput, setMessageInput] = useState('');
  const [showUserList, setShowUserList] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Get users from the chat context
  const users = onlineUsers;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeChat]);

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !activeChat) return;
    
    try {
      setSending(true);
      await sendMessage(activeChat, messageInput.trim());
      setMessageInput('');
    } catch (error) {
      console.error('Failed to send message:', error);
      // You could show an error toast here
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getChatId = (userId1: string, userId2: string) => {
    return [userId1, userId2].sort().join('_');
  };

  if (!isOpen) return null;

  return (
    <div className="chat-overlay">
      <div className="chat-container">
        <div className="chat-header">
          <div className="chat-header-left">
            <MessageSquare size={20} />
            <span>Chat</span>
            <div className="connection-status-container">
              {!isConnected && <span className="connection-status offline">Socket.IO: Offline</span>}
              {isConnected && <span className="connection-status online">Socket.IO: Online</span>}
              <span className="connection-status rest-api">REST API: Active</span>
            </div>
          </div>
          <div className="chat-header-right">
            <button 
              className="chat-toggle-btn"
              onClick={() => setShowUserList(!showUserList)}
              title={showUserList ? 'Hide Users' : 'Show Users'}
            >
              <Users size={16} />
            </button>
            <button className="chat-close-btn" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="chat-content">
          {showUserList && (
            <div className="chat-users-panel">
              <div className="chat-users-header">
                <h4>Online Users</h4>
                <div className="chat-users-header-right">
                  <span className="online-count">{onlineUsers.length}</span>
                  <button 
                    className="chat-refresh-btn"
                    onClick={loadOnlineUsers}
                    title="Refresh online users"
                  >
                    ↻
                  </button>
                </div>
              </div>
              <div className="chat-users-list">
                {loadingUsers ? (
                  <div className="chat-users-loading">
                    <p>Loading users...</p>
                  </div>
                ) : (
                  users.map(user => {
                    if (user.id === currentUser?.id) return null;
                    
                    const unreadCount = unreadCounts[getChatId(currentUser?.id || '', user.id)] || 0;
                    
                    return (
                      <div
                        key={user.id}
                        className={`chat-user-item ${activeChat === user.id ? 'active' : ''}`}
                        onClick={() => setActiveChat(user.id)}
                      >
                        <div className="chat-user-info">
                          <div className="chat-user-avatar">
                            {(user.display_name || user.email).charAt(0).toUpperCase()}
                          </div>
                          <div className="chat-user-details">
                            <span className="chat-user-name">
                              {user.display_name || 'No Name'}
                            </span>
                            <span className="chat-user-email">{user.email}</span>
                          </div>
                        </div>
                        <div className="chat-user-status">
                          <span className={`status-indicator ${user.online ? 'online' : 'offline'}`}></span>
                          {unreadCount > 0 && (
                            <span className="unread-badge">{unreadCount}</span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          <div className="chat-main">
            {activeChat ? (
              <>
                <div className="chat-messages-header">
                  <h4>
                    {users.find(u => u.id === activeChat)?.display_name || 'Chat'}
                  </h4>
                  <span className="chat-user-status">
                    {users.find(u => u.id === activeChat)?.online ? 'Online' : 'Offline'}
                  </span>
                </div>
                
                <div className="chat-messages" ref={chatContainerRef}>
                  {loadingHistory ? (
                    <div className="chat-message loading-message">
                      <p>Loading chat history...</p>
                    </div>
                  ) : (
                    getChatHistory(activeChat).map((message, index) => (
                      <div
                        key={index}
                        className={`chat-message ${message.from_user.id === currentUser?.id ? 'sent' : 'received'}`}
                      >
                        <div className="message-content">
                          <p>{message.body}</p>
                          <span className="message-time">
                            {new Date(message.created_at).toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                  
                  {/* Typing indicator - REMOVED */}
                  
                  <div ref={messagesEndRef} />
                </div>

                <div className="chat-input-container">
                  <textarea
                    value={messageInput}
                    onChange={(e) => {
                      setMessageInput(e.target.value);
                      // Typing indicators removed
                    }}
                    onKeyPress={handleKeyPress}
                    placeholder="Type a message..."
                    className="chat-input"
                    rows={3}
                  />
                  <button 
                    className="chat-send-btn"
                    onClick={handleSendMessage}
                    disabled={!messageInput.trim() || sending}
                  >
                    <Send size={16} />
                  </button>
                </div>
              </>
            ) : (
              <div className="chat-placeholder">
                <MessageSquare size={48} />
                <h3>Select a user to start chatting</h3>
                <p>Choose someone from the user list to begin a conversation</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat; 