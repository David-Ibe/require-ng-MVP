/**
 * Authentication Middleware (Development Version)
 */

const authenticateToken = (req, res, next) => {
  // For development, we'll skip authentication
  req.user = {
    id: 1,
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User'
  };
  next();
};

const requireVerification = (req, res, next) => {
  // For development, we'll skip verification requirement
  next();
};

module.exports = {
  authenticateToken,
  requireVerification
};
