import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { chatAPI } from '../services/api';

export interface Message {
  id: string;
  body: string;
  project_id: number;
  from_user: {
    id: string;
    email: string;
    display_name: string;
  };
  recipient_id: string;
  created_at: string;
}

export interface ChatUser {
  id: string;
  email: string;
  display_name: string;
  online: boolean;
}

interface ChatContextType {
  isConnected: boolean;
  messages: { [chatId: string]: Message[] };
  onlineUsers: ChatUser[];
  activeChat: string | null;
  setActiveChat: (userId: string | null) => void;
  sendMessage: (recipientId: string, body: string, projectId?: number) => Promise<void>;
  getChatHistory: (userId: string) => Message[];
  loadChatHistory: (recipientId: string, projectId?: number) => Promise<void>;
  markAsRead: (chatId: string) => void;
  unreadCounts: { [chatId: string]: number };
  loadOnlineUsers: () => Promise<void>;
  loadingHistory: boolean;
  loadingUsers: boolean;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

interface ChatProviderProps {
  children: ReactNode;
}

export const ChatProvider: React.FC<ChatProviderProps> = ({ children }) => {
  const { user: currentUser, authToken } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<{ [chatId: string]: Message[] }>({});
  const [onlineUsers, setOnlineUsers] = useState<ChatUser[]>([]);
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [unreadCounts, setUnreadCounts] = useState<{ [chatId: string]: number }>({});
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Initialize Socket.IO connection for real-time messaging only
  useEffect(() => {
    if (!currentUser?.id || !authToken) return;

    console.log('🔌 Initializing Socket.IO connection for real-time messaging...');
    
    const newSocket = io('http://localhost:4000', {
      auth: { token: authToken },
      forceNew: true,
      transports: ['websocket', 'polling'],
      upgrade: true,
      rememberUpgrade: true,
      timeout: 20000
    });

    setSocket(newSocket);

    // Connection events
    newSocket.on('connect', () => {
      console.log('✅ Connected to chat server for real-time messaging');
      setIsConnected(true);
      
      // 🔍 Debug: Log that we're listening for events
      console.log('🔍 Frontend: Now listening for new_message events');
    });

    newSocket.on('connect_error', (error) => {
      console.error('❌ Socket.IO connection failed:', error.message);
      setIsConnected(false);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('🔌 Disconnected from chat server:', reason);
      setIsConnected(false);
    });

    // 🔍 Debug: Listen for common events to see what's coming in
    newSocket.on('message', (...args) => {
      console.log('🔍 Frontend: Received message event:', args);
    });
    
    newSocket.on('chat_message', (...args) => {
      console.log('🔍 Frontend: Received chat_message event:', args);
    });
    
    newSocket.on('private_message', (...args) => {
      console.log('🔍 Frontend: Received private_message event:', args);
    });

    // ONLY handle new_message event for receiving messages
    newSocket.on('new_message', (message) => {
      console.log('📨 Real-time message received:', message);
      handleNewMessage(message);
    });

    return () => {
      console.log('🧹 Cleaning up Socket.IO connection for user:', currentUser.id);
      if (newSocket) {
        newSocket.disconnect();
      }
    };
  }, [currentUser?.id, authToken]);

  // Handle incoming real-time messages
  const handleNewMessage = async (message: Message) => {
    if (!currentUser?.id) {
      console.error('No current user available for handling message');
      return;
    }
    
    console.log('=== HANDLING REAL-TIME MESSAGE ===');
    console.log('Message data:', message);
    
    // 🔑 FIX: For incoming messages, use currentUser.id and sender.id
    const chatId = getChatId(currentUser.id, message.from_user.id);
    console.log('Adding real-time message to chat:', chatId);
    console.log('🔍 Debug: currentUser.id =', currentUser.id, 'message.from_user.id =', message.from_user.id);
    
    setMessages(prev => {
      const currentChatMessages = prev[chatId] || [];
      const updatedMessages = {
        ...prev,
        [chatId]: [...currentChatMessages, message]
      };
      console.log('Updated messages state with real-time message:', updatedMessages);
      return updatedMessages;
    });

    // Update unread count if chat is not active
    if (activeChat !== chatId) {
      setUnreadCounts(prev => ({
        ...prev,
        [chatId]: (prev[chatId] || 0) + 1
      }));
    }
    
    console.log('✅ Real-time message added to chat successfully');
    
    // 🔑 NEW: Save incoming message to database for persistence
    try {
      console.log('💾 Saving incoming message to database for persistence...');
      const response = await chatAPI.sendMessage({
        recipientId: currentUser.id, // Current user is the recipient
        body: message.body,
        projectId: message.project_id
      });
      
      if (response.data.success) {
        console.log('✅ Incoming message saved to database successfully');
        // Update local message with database ID if provided
        if (response.data.data && response.data.data.id) {
          setMessages(prev => ({
            ...prev,
            [chatId]: prev[chatId].map(msg => 
              msg.body === message.body && msg.from_user.id === message.from_user.id
                ? { ...msg, id: response.data.data.id }
                : msg
            )
          }));
        }
      } else {
        console.warn('⚠️ Incoming message received via Socket.IO but failed to save to database');
      }
    } catch (error) {
      console.error('❌ Failed to save incoming message to database:', error);
      // Don't throw error here - message was received via Socket.IO
    }
  };

  const getChatId = (userId1: string, userId2: string) => {
    // Create a consistent chat ID by sorting user IDs
    return [userId1, userId2].sort().join('_');
  };

  // Send message - try Socket.IO first for real-time, fallback to REST API
  const sendMessage = async (recipientId: string, body: string, projectId: number = 0) => {
    if (!currentUser?.id) {
      console.error('No current user ID available');
      return;
    }
    
    console.log('=== SENDING MESSAGE ===');
    console.log('Current user:', currentUser.id);
    console.log('Recipient ID:', recipientId);
    console.log('Message body:', body);
    console.log('Project ID:', projectId);
    
    try {
      // Try Socket.IO first for real-time delivery
      if (socket && isConnected) {
        console.log('🚀 Using Socket.IO for real-time message delivery...');
        console.log('Emitting private_message event to backend...');
        
        socket.emit('private_message', {
          recipientId,
          body,
          projectId
        });
        
        console.log('✅ private_message event emitted successfully');
        
        // Create local message for immediate display
        const newMessage: Message = {
          id: Date.now().toString(),
          body,
          project_id: projectId,
          from_user: {
            id: currentUser.id,
            email: currentUser.email,
            display_name: currentUser.display_name || currentUser.name || 'You'
          },
          recipient_id: recipientId,
          created_at: new Date().toISOString()
        };

        const chatId = getChatId(currentUser.id, recipientId);
        console.log('Adding local message to chat:', chatId);
        
        setMessages(prev => {
          const currentChatMessages = prev[chatId] || [];
          const updatedMessages = {
            ...prev,
            [chatId]: [...currentChatMessages, newMessage]
          };
          console.log('Updated messages state after local message:', updatedMessages);
          return updatedMessages;
        });
        
        console.log('✅ Local message added successfully');
        
        // 🔑 NEW: Save message to database for persistence
        try {
          console.log('💾 Saving message to database for persistence...');
          const response = await chatAPI.sendMessage({
            recipientId,
            body,
            projectId
          });
          
          if (response.data.success) {
            console.log('✅ Message saved to database successfully');
            // Update local message with database ID if provided
            if (response.data.data && response.data.data.id) {
              setMessages(prev => ({
                ...prev,
                [chatId]: prev[chatId].map(msg => 
                  msg.id === newMessage.id 
                    ? { ...msg, id: response.data.data.id }
                    : msg
                )
              }));
            }
          } else {
            console.warn('⚠️ Message sent via Socket.IO but failed to save to database');
          }
        } catch (error) {
          console.error('❌ Failed to save message to database:', error);
          // Don't throw error here - message was delivered via Socket.IO
        }
      } else {
        // Fallback to REST API if Socket.IO is not available
        console.log('📡 Socket.IO not available, using REST API fallback...');
        
        const response = await chatAPI.sendMessage({
          recipientId,
          body,
          projectId
        });

        if (response.data.success) {
          console.log('✅ Message sent via REST API successfully');
          
          const newMessage: Message = {
            id: Date.now().toString(),
            body,
            project_id: projectId,
            from_user: {
              id: currentUser.id,
              email: currentUser.email,
              display_name: currentUser.display_name || currentUser.name || 'You'
            },
            recipient_id: recipientId,
            created_at: new Date().toISOString()
          };

          const chatId = getChatId(currentUser.id, recipientId);
          setMessages(prev => ({
            ...prev,
            [chatId]: [...(prev[chatId] || []), newMessage]
          }));
        }
      }
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      throw error;
    }
  };

  const getChatHistory = (userId: string): Message[] => {
    if (!currentUser?.id) return [];
    const chatId = getChatId(currentUser.id, userId);
    console.log('=== GETTING CHAT HISTORY ===');
    console.log('Requested user ID:', userId);
    console.log('Current user ID:', currentUser.id);
    console.log('Generated chat ID:', chatId);
    console.log('Available chat IDs:', Object.keys(messages));
    console.log('Messages for this chat:', messages[chatId] || []);
    return messages[chatId] || [];
  };

  const markAsRead = (chatId: string) => {
    setUnreadCounts(prev => ({
      ...prev,
      [chatId]: 0
    }));
  };

  const handleSetActiveChat = async (userId: string | null) => {
    setActiveChat(userId);
    if (userId && currentUser?.id) {
      const chatId = getChatId(currentUser.id, userId);
      markAsRead(chatId);
      
      // Load chat history when selecting a user
      await loadChatHistory(userId);
    }
  };

  const loadChatHistory = async (recipientId: string, projectId: number = 0) => {
    if (!currentUser?.id) return;
    
    try {
      setLoadingHistory(true);
      console.log('Loading chat history for recipient:', recipientId);
      
      const response = await chatAPI.getChatHistory(recipientId, projectId, 50, 0);
      
      if (response.data.success) {
        console.log('Chat history loaded:', response.data.data);
        
        const chatId = getChatId(currentUser.id, recipientId);
        setMessages(prev => ({
          ...prev,
          [chatId]: response.data.data
        }));
      }
    } catch (error) {
      console.error('Failed to load chat history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Load online users from REST API (no Socket.IO for this)
  const loadOnlineUsers = async () => {
    try {
      setLoadingUsers(true);
      console.log('Loading online users from REST API...');
      const response = await chatAPI.getOnlineUsers();
      console.log('REST API response:', response.data);
      
      if (response.data.success) {
        console.log('Setting online users from REST API:', response.data.data);
        setOnlineUsers(response.data.data);
      } else {
        console.log('REST API returned success: false');
      }
    } catch (error) {
      console.error('Failed to load online users from REST API:', error);
    } finally {
      setLoadingUsers(false);
    }
  };

  // Load online users when component mounts and set up polling
  useEffect(() => {
    if (currentUser?.id) {
      loadOnlineUsers();
      
      // Set up polling for online users (every 30 seconds)
      const interval = setInterval(loadOnlineUsers, 30000);
      return () => clearInterval(interval);
    }
  }, [currentUser?.id]);

  // Debug effect to log messages state changes
  useEffect(() => {
    console.log('=== MESSAGES STATE UPDATED ===');
    console.log('Current messages state:', messages);
    console.log('Available chat IDs:', Object.keys(messages));
    Object.entries(messages).forEach(([chatId, chatMessages]) => {
      console.log(`Chat ${chatId}:`, chatMessages.length, 'messages');
    });
  }, [messages]);

  const value: ChatContextType = {
    isConnected,
    messages,
    onlineUsers,
    activeChat,
    setActiveChat: handleSetActiveChat,
    sendMessage,
    getChatHistory,
    loadChatHistory,
    markAsRead,
    unreadCounts,
    loadOnlineUsers,
    loadingHistory,
    loadingUsers
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
}; 