import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'quickcourt-secret-key-2024';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';

// Generate access token
export const generateToken = (userId, role) => {
  return jwt.sign(
    { 
      userId, 
      role
    },
    JWT_SECRET,
    { 
      expiresIn: JWT_EXPIRE
    }
  );
};

// Verify token
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid token');
  }
};
