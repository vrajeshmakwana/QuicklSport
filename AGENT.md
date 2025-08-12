# QuickCourt Development Guide

## Quick Commands

### Development
```bash
# Start both frontend and backend
npm run dev

# Start frontend only
npm run client

# Start backend only  
npm run server

# Seed database with sample data
npm run seed
```

### Build & Test
```bash
# Build frontend for production
npm run build

# Lint code
npm run lint

# Preview production build
npm run preview
```

### Backend Commands
```bash
cd server

# Start backend in development mode
npm run dev

# Start backend in production mode
npm start

# Seed database
npm run seed
```

## Project Structure

### Frontend (`/src`)
- **components/**: Reusable UI components
  - `Layout/`: Navigation, headers, footers
  - `UI/`: Button3D, Card3D, form elements
- **pages/**: Page-level components
  - `Auth/`: Login, Signup pages
  - `User/`: User-facing pages (Venues, Bookings, Profile)
  - `Owner/`: Facility owner pages (Dashboard, Facilities, Bookings)
- **context/**: React contexts for state management
- **services/**: API integration layer
- **types/**: TypeScript type definitions

### Backend (`/server`)
- **models/**: MongoDB/Mongoose schemas
- **routes/**: Express route handlers
- **middleware/**: Custom middleware (auth, validation, etc.)
- **utils/**: Utility functions (JWT, email, etc.)
- **config/**: Database and app configuration
- **scripts/**: Database seeding and maintenance scripts

## Key Technologies

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **React Router DOM** for routing
- **Lucide React** for icons

### Backend
- **Express.js** web framework
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Bcrypt** for password hashing
- **Nodemailer** for emails
- **Multer** for file uploads
- **Express Validator** for input validation

## Authentication Flow

1. User signs up with email/password
2. Backend sends OTP to email for verification
3. User verifies email with OTP
4. JWT tokens (access + refresh) are issued
5. Frontend stores tokens in localStorage
6. API requests include Authorization header
7. Backend validates tokens on protected routes

## Database Models

### Core Models
- **User**: Users, facility owners, admins
- **Facility**: Sports facilities/venues
- **Court**: Individual courts within facilities  
- **Booking**: Court reservations
- **Review**: User reviews and ratings
- **TimeSlot**: Available booking time slots

### Key Relationships
- User → Booking (one-to-many)
- Facility → Court (one-to-many)
- Facility → Booking (one-to-many)
- User → Review (one-to-many)
- Booking → Review (one-to-one)

## API Architecture

### Route Structure
```
/api
├── /auth          # Authentication endpoints
├── /users         # User profile and bookings
├── /facilities    # Public facility data
├── /courts        # Court details and availability
├── /bookings      # Booking management
├── /owner         # Facility owner endpoints
├── /admin         # Admin management endpoints
└── /upload        # File upload endpoints
```

### Middleware Chain
1. **Security**: Helmet, CORS, Rate limiting
2. **Parsing**: JSON, URL-encoded bodies
3. **Authentication**: JWT validation
4. **Authorization**: Role-based access control
5. **Validation**: Input validation with express-validator
6. **Error Handling**: Centralized error handler

## Development Workflow

### Adding New Features
1. **Backend First**:
   - Create/update database models
   - Implement API routes with validation
   - Add middleware if needed
   - Test with Postman/curl

2. **Frontend Integration**:
   - Add API methods to `services/api.js`
   - Update TypeScript types
   - Create/update React components
   - Connect components to API

### Code Style Guidelines
- Use TypeScript for type safety
- Follow React functional components + hooks
- Use async/await for asynchronous operations
- Implement proper error handling
- Add input validation on both frontend and backend
- Use consistent naming conventions

## Environment Variables

### Frontend (`.env`)
```env
VITE_API_URL=http://localhost:5000/api
VITE_UPLOAD_URL=http://localhost:5000/uploads
VITE_APP_NAME=QuickCourt
```

### Backend (`server/.env`)
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/quickcourt
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-refresh-secret
EMAIL_HOST=smtp.gmail.com
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
FRONTEND_URL=http://localhost:5173
```

## Common Issues & Solutions

### MongoDB Connection
- Ensure MongoDB is running
- Check connection string in `.env`
- Verify database permissions

### CORS Issues
- Backend CORS is configured for `http://localhost:5173`
- Update CORS settings if frontend port changes

### Authentication Problems
- Check JWT secret configuration
- Verify token expiration settings
- Clear localStorage if tokens are corrupted

### File Upload Issues
- Ensure `uploads/` directory exists
- Check file size limits in backend config
- Verify file type restrictions

## Testing

### Manual Testing Accounts
After running `npm run seed`:
- **User**: john@example.com / password123
- **Owner**: sarah@example.com / password123
- **Admin**: admin@quickcourt.com / password123

### API Testing
Use tools like Postman or curl to test API endpoints:
```bash
# Get facilities
curl http://localhost:5000/api/facilities

# Login user
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}'
```

## Deployment

### Frontend (Vite Build)
```bash
npm run build
# Deploy dist/ folder to static hosting
```

### Backend (Node.js)
```bash
cd server
npm start
# Deploy to Node.js hosting platform
```

### Environment Setup
- Set production environment variables
- Use production MongoDB instance
- Configure email service (SendGrid, etc.)
- Set up file storage (AWS S3, etc.)

## Performance Considerations

### Frontend
- Use React.memo() for expensive components
- Implement proper loading states
- Optimize images and assets
- Use code splitting for large components

### Backend
- Add database indexes for frequent queries
- Implement pagination for large datasets
- Use caching for static data
- Optimize MongoDB aggregation pipelines

### Database
- Index commonly queried fields
- Use compound indexes for multi-field queries
- Monitor query performance
- Implement proper data validation

## Security Best Practices

### Authentication
- Use strong JWT secrets
- Implement proper token expiration
- Clear tokens on logout
- Validate all user inputs

### Data Protection
- Hash passwords with bcrypt
- Sanitize database queries
- Implement rate limiting
- Use HTTPS in production

### File Uploads
- Validate file types and sizes
- Scan uploaded files for malware
- Store files outside web root
- Implement access controls
