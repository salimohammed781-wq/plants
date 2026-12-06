import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { askPlantAgent, diagnosePlantImage } from './server/gemini.ts';
import { getWeatherForLocation, WeatherQuotaError } from './server/weather.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'nabtati' });
  });

  app.get('/api/weather', async (req, res) => {
    try {
      const lat = req.query.lat ? Number(req.query.lat) : undefined;
      const lng = req.query.lng ? Number(req.query.lng) : undefined;
      const city = typeof req.query.city === 'string' ? req.query.city : undefined;
      const lang = req.query.lang === 'en' ? 'en' : 'ar';

      const weather = await getWeatherForLocation({ lat, lng, city, lang });
      res.json({ weather });
    } catch (error) {
      if (error instanceof WeatherQuotaError) {
        res.status(429).json({ error: error.message, quotaExceeded: true });
        return;
      }
      const message = error instanceof Error ? error.message : 'Unable to load weather data.';
      console.error('Weather lookup error:', error);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/plants/diagnose', async (req, res) => {
    try {
      const { imageBase64, mimeType, userNotes, lang, weatherContext } = req.body ?? {};
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({
          error:
            lang === 'en'
              ? 'Please attach a valid plant photo before scanning.'
              : 'يرجى إرفاق صورة صالحة للنبتة قبل بدء الفحص.',
        });
        return;
      }

      const diagnosis = await diagnosePlantImage({
        imageBase64,
        mimeType: typeof mimeType === 'string' ? mimeType : 'image/jpeg',
        userNotes: typeof userNotes === 'string' ? userNotes : undefined,
        lang: lang === 'en' ? 'en' : 'ar',
        weatherContext: weatherContext && typeof weatherContext === 'object' ? weatherContext : undefined,
      });

      res.json({ diagnosis });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to analyze the plant image via AI.';
      console.error('Plant diagnose error:', error);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/plants/agent', async (req, res) => {
    try {
      const { plant, history, userMessage, imageBase64, mimeType, lang, weatherContext } =
        req.body ?? {};
      if (!plant || !userMessage || typeof userMessage !== 'string') {
        res.status(400).json({
          error:
            lang === 'en'
              ? 'Plant profile or question text is missing.'
              : 'بيانات النبتة أو نص السؤال غير مكتمل.',
        });
        return;
      }

      const result = await askPlantAgent({
        plant,
        history: Array.isArray(history) ? history : [],
        userMessage,
        imageBase64: typeof imageBase64 === 'string' ? imageBase64 : undefined,
        mimeType: typeof mimeType === 'string' ? mimeType : undefined,
        lang: lang === 'en' ? 'en' : 'ar',
        weatherContext: weatherContext && typeof weatherContext === 'object' ? weatherContext : undefined,
      });

      res.json(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to communicate with the plant AI agent.';
      console.error('Plant agent error:', error);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Nabtati server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
