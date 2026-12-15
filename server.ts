import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getPublicSupabaseConfig,
  getSupabaseEnvStatus,
} from './server/supabaseClient';
import {
  cancelSupabaseBooking,
  completeSupabaseBooking,
  createSupabaseBooking,
  loadSkillSwapFromSupabase,
  submitSupabaseRating,
  verifySupabaseConnectionAndSchema,
} from './server/skillSwapService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const parsedEnv = dotenv.parse(fs.readFileSync(envPath));
  for (const [key, value] of Object.entries(parsedEnv)) {
    const current = process.env[key]?.trim() ?? '';
    const isInvalidUrl = key === 'SUPABASE_URL' && !/^https?:\/\//i.test(current);
    if ((!current || isInvalidUrl) && value.trim()) {
      process.env[key] = value.trim();
    }
  }
}

const PORT = Number(process.env.PORT) || 3000;

function mapErrorStatus(code: string): number {
  switch (code) {
    case 'OFFER_NOT_FOUND':
    case 'SLOT_NOT_FOUND':
    case 'MEMBER_NOT_FOUND':
    case 'BOOKING_NOT_FOUND':
      return 404;
    case 'SLOT_ALREADY_BOOKED':
    case 'SLOT_IN_PAST':
    case 'MAX_ACTIVE_BOOKINGS_REACHED':
    case 'BOOKING_TIME_OVERLAP':
    case 'INSUFFICIENT_CREDITS':
    case 'BOOKING_NOT_CANCELLABLE':
    case 'BOOKING_NOT_COMPLETABLE':
    case 'SESSION_NOT_COMPLETED':
    case 'ALREADY_RATED':
      return 409;
    case 'UNAUTHORIZED_CANCELLATION':
    case 'UNAUTHORIZED_COMPLETION':
    case 'UNAUTHORIZED_RATING':
    case 'SELF_BOOKING_FORBIDDEN':
      return 403;
    case 'WALLET_UPDATE_FAILED':
    case 'REFUND_TRANSACTION_FAILED':
    case 'EARNING_TRANSACTION_FAILED':
      return 500;
    default:
      return 400;
  }
}

function mapErrorMessage(code: string): string {
  switch (code) {
    case 'OFFER_NOT_FOUND':
      return 'The selected skill offer could not be found.';
    case 'SLOT_NOT_FOUND':
      return 'The selected time slot could not be found for this offer.';
    case 'MEMBER_NOT_FOUND':
      return 'Member account record was not found.';
    case 'BOOKING_NOT_FOUND':
      return 'Booking record was not found.';
    case 'SELF_BOOKING_FORBIDDEN':
      return 'You cannot book your own skill offer.';
    case 'INSUFFICIENT_CREDITS':
      return 'Insufficient credits in your wallet for this session.';
    case 'SLOT_ALREADY_BOOKED':
      return 'This time slot has already been booked.';
    case 'SLOT_IN_PAST':
      return 'This time slot is in the past and cannot be booked.';
    case 'MAX_ACTIVE_BOOKINGS_REACHED':
      return 'Active booking limit reached: you can have at most 3 active bookings at once.';
    case 'BOOKING_TIME_OVERLAP':
      return 'This time slot overlaps with another active session on your schedule.';
    case 'BOOKING_NOT_CANCELLABLE':
      return 'Only upcoming bookings can be cancelled.';
    case 'BOOKING_NOT_COMPLETABLE':
      return 'Only upcoming bookings can be marked as completed.';
    case 'UNAUTHORIZED_CANCELLATION':
      return 'Only the learner who booked this session can cancel it.';
    case 'UNAUTHORIZED_COMPLETION':
      return 'Only the mentor for this offer can mark the session completed.';
    case 'SESSION_NOT_COMPLETED':
      return 'Sessions can only be rated after completion.';
    case 'UNAUTHORIZED_RATING':
      return 'Only the learner can submit a rating for this session.';
    case 'ALREADY_RATED':
      return 'You have already rated this session.';
    case 'INVALID_SCORE':
      return 'Rating score must be an integer between 1 and 5.';
    case 'WALLET_UPDATE_FAILED':
      return 'Wallet transaction failed; booking was safely rolled back.';
    default:
      return code;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Safe public config check (never exposes SUPABASE_SECRET_KEY)
  app.get('/api/config/supabase', (_req: Request, res: Response) => {
    res.json(getPublicSupabaseConfig());
  });

  // Real database connection & 6-table schema verification
  app.get('/api/health/supabase', async (_req: Request, res: Response) => {
    try {
      const report = await verifySupabaseConnectionAndSchema();
      res.json(report);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Verification error';
      res.status(500).json({
        configured: getSupabaseEnvStatus().configured,
        connected: false,
        allTablesPresent: false,
        tables: [],
        reason: message,
      });
    }
  });

  // Bootstrap all SkillSwap records from Supabase (or signal fallback mode)
  app.get('/api/skillswap/state', async (_req: Request, res: Response) => {
    const env = getSupabaseEnvStatus();
    if (!env.configured) {
      res.json({ mode: 'fallback', configured: false });
      return;
    }

    try {
      const data = await loadSkillSwapFromSupabase();
      if (!data.configured) {
        res.json({ mode: 'fallback', configured: false });
        return;
      }
      res.json({ mode: 'supabase', ...data });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Database read failed';
      res.status(502).json({
        mode: 'fallback',
        configured: true,
        error: message,
      });
    }
  });

  // Atomic booking creation
  app.post('/api/skillswap/bookings', async (req: Request, res: Response) => {
    const { learnerId, offerId, slotId, notes } = req.body ?? {};
    if (
      typeof learnerId !== 'string' ||
      typeof offerId !== 'string' ||
      typeof slotId !== 'string' ||
      !learnerId.trim() ||
      !offerId.trim() ||
      !slotId.trim()
    ) {
      res.status(400).json({ error: 'learnerId, offerId, and slotId are required.' });
      return;
    }

    try {
      const created = await createSupabaseBooking({
        learnerId: learnerId.trim(),
        offerId: offerId.trim(),
        slotId: slotId.trim(),
        notes: typeof notes === 'string' ? notes.slice(0, 300) : undefined,
      });
      res.status(201).json({ booking: created });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'BOOKING_FAILED';
      res.status(mapErrorStatus(code)).json({ error: code, message: mapErrorMessage(code) });
    }
  });

  // Atomic booking cancellation & refund
  app.post('/api/skillswap/bookings/:id/cancel', async (req: Request, res: Response) => {
    const bookingId = String(req.params.id ?? '').trim();
    const { memberId } = req.body ?? {};
    if (!bookingId || typeof memberId !== 'string' || !memberId.trim()) {
      res.status(400).json({ error: 'bookingId and memberId are required.' });
      return;
    }

    try {
      const updated = await cancelSupabaseBooking(bookingId, memberId.trim());
      res.json({ booking: updated });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'CANCELLATION_FAILED';
      res.status(mapErrorStatus(code)).json({ error: code, message: mapErrorMessage(code) });
    }
  });

  // Atomic session completion & mentor earnings
  app.post('/api/skillswap/bookings/:id/complete', async (req: Request, res: Response) => {
    const bookingId = String(req.params.id ?? '').trim();
    const { mentorId } = req.body ?? {};
    if (!bookingId || typeof mentorId !== 'string' || !mentorId.trim()) {
      res.status(400).json({ error: 'bookingId and mentorId are required.' });
      return;
    }

    try {
      const updated = await completeSupabaseBooking(bookingId, mentorId.trim());
      res.json({ booking: updated });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'COMPLETION_FAILED';
      res.status(mapErrorStatus(code)).json({ error: code, message: mapErrorMessage(code) });
    }
  });

  // Session rating submission
  app.post('/api/skillswap/ratings', async (req: Request, res: Response) => {
    const { bookingId, learnerId, score, comment } = req.body ?? {};
    if (
      typeof bookingId !== 'string' ||
      typeof learnerId !== 'string' ||
      typeof score !== 'number' ||
      !bookingId.trim() ||
      !learnerId.trim()
    ) {
      res.status(400).json({ error: 'bookingId, learnerId, and numeric score (1-5) are required.' });
      return;
    }

    try {
      const rating = await submitSupabaseRating({
        bookingId: bookingId.trim(),
        learnerId: learnerId.trim(),
        score,
        comment: typeof comment === 'string' ? comment.slice(0, 400) : '',
      });
      res.status(201).json({ rating });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'RATING_FAILED';
      res.status(mapErrorStatus(code)).json({ error: code, message: mapErrorMessage(code) });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillSwap server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SkillSwap server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
