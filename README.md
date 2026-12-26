# VoiceLearn
Accessible MERN learning app for visually impaired students.

## Run
Needs Node 20+ and MongoDB (local, or put a MongoDB Atlas connection string in MONGO_URI).

    cd backend && cp .env.example .env    # set JWT_SECRET
    npm install && npm run seed && npm start
    # second terminal
    cd frontend && cp .env.example .env && npm install && npm run dev

Open http://localhost:5173. Demo: student@demo.com or teacher@demo.com, password Demo@1234.

## How it works (for your interview)
- Login: bcrypt checks the hash, then the server signs a JWT holding id and role.
- `protect(role)`: verifies the JWT (401) and checks the role (403).
- Upload: Multer saves the file in `uploads/`; MongoDB stores only its path.
- History: `populate` replaces lessonId with the lesson document.
- OCR: the image stays in memory and Tesseract.js extracts text (first run downloads language data).
- Speech: the browser's Web Speech API; no server needed.

## API
- POST /api/auth/register, /login
- GET, POST /api/lessons; GET, PUT, DELETE /api/lessons/:id
- GET /api/students/profile, /history; POST /history
- POST /api/ai/ocr

## Interview questions
1. Why hash passwords instead of encrypting them?
2. What is the difference between 401 and 403?
3. How do you stop one teacher editing another's lesson?
4. Where is the JWT stored, and what is the XSS risk of localStorage?
5. Why not store video files inside MongoDB?

## Not built yet / limits
AI image description, voice commands, landing, profile and settings pages.
Uploaded media URLs are public to anyone who has the link. Teacher registration is open.
