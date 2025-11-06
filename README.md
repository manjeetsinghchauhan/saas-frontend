# SaaS Frontend Application

A modern React-based frontend application for your SaaS POC API, built with TypeScript, Tailwind CSS, and React Router.

## Features

- 🚀 **Modern React 18** with TypeScript
- 🎨 **Tailwind CSS** for beautiful, responsive design
- 🔐 **Authentication system** with JWT tokens
- 📱 **Responsive design** for mobile and desktop
- 🧭 **React Router** for navigation
- 📊 **Dashboard** with statistics and activity feed
- 👤 **User profile management**
- 🔌 **API service layer** ready for your backend
- 📝 **Form handling** with validation

## Tech Stack

- **Frontend Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with custom components
- **Routing**: React Router v6
- **HTTP Client**: Axios
- **Icons**: Lucide React
- **State Management**: React Context API
- **Build Tool**: Create React App

## Prerequisites

- Node.js 16+ 
- npm or yarn
- Your SaaS POC API running (default: http://localhost:3001)

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory:

```env
REACT_APP_API_URL=http://localhost:3001/api
```

**Note**: Replace the URL with your actual SaaS POC API endpoint.

### 3. Start Development Server

```bash
npm start
```

The application will open at [http://localhost:3000](http://localhost:3000).

### 4. Build for Production

```bash
npm run build
```

## Project Structure

```
src/
├── components/          # Reusable UI components
│   └── Layout.tsx      # Main layout with sidebar
├── contexts/           # React Context providers
│   └── AuthContext.tsx # Authentication state management
├── pages/              # Page components
│   ├── Dashboard.tsx   # Main dashboard
│   ├── Login.tsx       # Login page
│   ├── Profile.tsx     # User profile page
│   └── Register.tsx    # Registration page
├── services/           # API and external services
│   └── api.ts         # HTTP client and API endpoints
├── types/              # TypeScript type definitions
│   └── index.ts       # All interfaces and types
├── hooks/              # Custom React hooks
├── utils/              # Utility functions
├── App.tsx            # Main application component
└── index.tsx          # Application entry point
```

## API Integration

The application is pre-configured to work with your SaaS POC API. The main API endpoints are:

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile

### Dashboard
- `GET /api/dashboard/stats` - Dashboard statistics
- `GET /api/dashboard/activity` - Recent activity
- `GET /api/dashboard/events` - Upcoming events

### Users
- `GET /api/users` - Get all users
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Projects
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Create new project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

## Customization

### Styling
- Modify `tailwind.config.js` for theme customization
- Update `src/index.css` for custom CSS classes
- Use Tailwind utility classes throughout components

### Components
- Add new components in `src/components/`
- Create new pages in `src/pages/`
- Extend the routing in `src/App.tsx`

### API
- Update API endpoints in `src/services/api.ts`
- Modify request/response handling as needed
- Add new API methods for additional features

## Available Scripts

- `npm start` - Start development server
- `npm run build` - Build for production
- `npm test` - Run test suite
- `npm run eject` - Eject from Create React App (not recommended)

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Troubleshooting

### Common Issues

1. **API Connection Error**: Ensure your SaaS POC API is running and accessible
2. **Build Errors**: Clear `node_modules` and reinstall dependencies
3. **Styling Issues**: Verify Tailwind CSS is properly configured

### Development Tips

- Use React Developer Tools for debugging
- Check browser console for API errors
- Verify environment variables are set correctly

## License

This project is licensed under the MIT License.

## Support

For support or questions, please refer to your SaaS POC API documentation or create an issue in the repository.
