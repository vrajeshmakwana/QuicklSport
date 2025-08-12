# QuickCourt - Sports Booking Platform

A modern, full-stack sports facility booking platform built with React, TypeScript, Node.js, Express, and MongoDB.

## Features

### User Features
- 🔐 **Authentication**: Email/password login with OTP verification
- 🏟️ **Facility Discovery**: Search and filter sports facilities
- 📅 **Court Booking**: Real-time availability and booking system
- ⭐ **Reviews & Ratings**: Rate and review facilities
- 📱 **User Dashboard**: Manage bookings and profile

### Facility Owner Features
- 🏢 **Facility Management**: Add and manage sports facilities
- 🏀 **Court Management**: Configure courts, pricing, and availability
- 📊 **Dashboard Analytics**: Booking trends, revenue, and performance metrics
- 📋 **Booking Management**: View and manage all bookings

### Admin Features
- 👥 **User Management**: Manage users and facility owners
- ✅ **Facility Approval**: Approve/reject facility submissions
- 🛡️ **Content Moderation**: Review and moderate user content
- 📈 **Analytics**: Platform-wide analytics and reporting

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **Lucide React** for icons
- **React Router** for navigation

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Bcrypt** for password hashing
- **Nodemailer** for email services
- **Multer** for file uploads

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (local or cloud)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd project-bolt-new/project
   ```

2. **Install dependencies**
   ```bash
   # Install frontend dependencies
   npm install

   # Install backend dependencies
   cd server
   npm install
   cd ..
   ```

3. **Configure environment variables**
   
   **Frontend** (`.env`):
   ```env
   VITE_API_URL=http://localhost:5000/api
   VITE_UPLOAD_URL=http://localhost:5000/uploads
   ```

   **Backend** (`server/.env`):
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/quickcourt
   
   JWT_SECRET=your-super-secret-jwt-key
   JWT_REFRESH_SECRET=your-super-secret-refresh-key
   JWT_EXPIRE=24h
   JWT_REFRESH_EXPIRE=7d
   
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password
   
   FRONTEND_URL=http://localhost:5173
   ```

4. **Start MongoDB**
   Make sure MongoDB is running on your system.

5. **Seed the database** (optional)
   ```bash
   npm run seed
   ```

6. **Start the development servers**
   ```bash
   # Start both frontend and backend
   npm run dev
   
   # OR start them separately:
   npm run client  # Frontend only
   npm run server  # Backend only
   ```

7. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000/api

## Default Login Credentials

After seeding the database, you can use these accounts:

- **User**: john@example.com / password123
- **Facility Owner**: sarah@example.com / password123  
- **Admin**: admin@quickcourt.com / password123

## Project Structure

```
project/
├── src/                    # Frontend source code
│   ├── components/         # React components
│   ├── pages/             # Page components
│   ├── context/           # React contexts
│   ├── services/          # API services
│   ├── types/             # TypeScript types
│   └── data/              # Mock data (legacy)
├── server/                # Backend source code
│   ├── models/            # MongoDB models
│   ├── routes/            # Express routes
│   ├── middleware/        # Custom middleware
│   ├── utils/             # Utility functions
│   ├── config/            # Configuration files
│   └── scripts/           # Database scripts
└── uploads/               # File uploads directory
```

## API Documentation

### Authentication Endpoints
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/verify-email` - Email verification
- `POST /api/auth/forgot-password` - Password reset request
- `POST /api/auth/reset-password` - Password reset

### User Endpoints
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/bookings` - Get user bookings
- `POST /api/users/bookings` - Create booking
- `PUT /api/users/bookings/:id/cancel` - Cancel booking

### Facility Endpoints
- `GET /api/facilities` - List facilities (with filters)
- `GET /api/facilities/:id` - Get facility details
- `GET /api/facilities/:id/courts` - Get facility courts
- `GET /api/facilities/:id/reviews` - Get facility reviews

### Owner Endpoints
- `GET /api/owner/dashboard` - Owner dashboard
- `GET /api/owner/facilities` - Owner's facilities
- `POST /api/owner/facilities` - Create facility
- `PUT /api/owner/facilities/:id` - Update facility

### Admin Endpoints
- `GET /api/admin/dashboard` - Admin dashboard
- `GET /api/admin/facilities/pending` - Pending facilities
- `PUT /api/admin/facilities/:id/approve` - Approve facility
- `GET /api/admin/users` - Manage users

## Development

### Running Tests
```bash
# Frontend tests
npm test

# Backend tests
cd server && npm test
```

### Building for Production
```bash
# Build frontend
npm run build

# Start production server
cd server && npm start
```

### Database Management
```bash
# Seed database with sample data
npm run seed

# Reset database (clears all data)
cd server && node scripts/resetDb.js
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, please email support@quickcourt.com or create an issue in the repository.
