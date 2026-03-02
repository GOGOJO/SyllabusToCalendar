import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });
import express from 'express';
import cors from 'cors';
import uploadRouter from './routes/upload.js';
import authRouter from './routes/auth.js';
import calendarRouter from './routes/calendar.js';

const app = express();
const PORT = process.env.PORT || 4000;
// Render sets RENDER_EXTERNAL_URL; use it for CORS when CLIENT_URL not set
const CLIENT_URL = process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173';

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/upload', uploadRouter);
app.use('/api/auth', authRouter);
app.use('/api/calendar', calendarRouter);

app.get('/health', (_req, res) => res.json({ ok: true }));

// Serve React build in production (e.g. Render)
if (process.env.NODE_ENV === 'production') {
  const clientDist = path.join(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
