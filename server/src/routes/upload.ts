import { Router } from 'express';
import multer from 'multer';
import { extractTextFromPdf } from '../services/pdfParser.js';
import { extractTextFromImage, isSupportedImage } from '../services/imageParser.js';
import { extractEventsFromText } from '../services/dateExtractor.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const router = Router();

router.post('/', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    const courseName = (req.body.courseName as string) || (req.query.courseName as string) || 'Course';

    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    let text: string;
    const mimetype = file.mimetype.toLowerCase();

    if (mimetype === 'application/pdf') {
      const result = await extractTextFromPdf(file.buffer);
      text = result.text;
    } else if (isSupportedImage(mimetype)) {
      const result = await extractTextFromImage(file.buffer);
      text = result.text;
    } else {
      res.status(400).json({
        error: 'Unsupported file type. Use PDF or image (JPEG, PNG, WebP, GIF).',
      });
      return;
    }

    if (!text || text.trim().length < 10) {
      res.status(422).json({
        error: 'Could not extract enough text from the file. Try a clearer PDF or image.',
      });
      return;
    }

    const events = extractEventsFromText(text, { courseName });
    res.json({ events, courseName });
  } catch (err) {
    console.error('Upload/extract error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to process file',
    });
  }
});

export default router;
