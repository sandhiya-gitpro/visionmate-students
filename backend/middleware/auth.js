import jwt from 'jsonwebtoken';
// protect() allows any logged-in user; protect('teacher') allows only teachers
export const protect = (role) => (req, res, next) => {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Please log in' });
  }
  if (role && req.user.role !== role) return res.status(403).json({ message: 'Not allowed' });
  next();
};
