import { SupabaseClient } from '@supabase/supabase-js';
import { getServerSupabaseAdmin, getSupabaseEnvStatus } from './supabaseClient';
import { INITIAL_MARKETPLACE_OFFERS } from '../src/data/marketplaceOffers';

export const REQUIRED_TABLES = [
  'members',
  'skill_offers',
  'time_slots',
  'bookings',
  'wallet_transactions',
  'ratings',
] as const;

export type RequiredTableName = (typeof REQUIRED_TABLES)[number];

export interface TableInspectionResult {
  table: RequiredTableName;
  exists: boolean;
  columns: string[];
  rowCountSample: number;
  error: string | null;
}

export interface SupabaseVerificationReport {
  configured: boolean;
  connected: boolean;
  allTablesPresent: boolean;
  tables: TableInspectionResult[];
  reason: string;
}

interface OpenApiDefinition {
  properties?: Record<string, unknown>;
}

async function fetchPostgrestColumns(
  url: string,
  secretKey: string
): Promise<Record<string, string[]>> {
  const endpoint = `${url.replace(/\/+$/, '')}/rest/v1/`;
  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      apikey: secretKey,
      Authorization: `Bearer ${secretKey}`,
      Accept: 'application/openapi+json',
    },
  });

  if (!response.ok) {
    throw new Error(`PostgREST schema request failed with HTTP ${response.status}`);
  }

  const doc = (await response.json()) as {
    definitions?: Record<string, OpenApiDefinition>;
  };

  const result: Record<string, string[]> = {};
  if (doc.definitions && typeof doc.definitions === 'object') {
    for (const [tableName, def] of Object.entries(doc.definitions)) {
      if (def && def.properties && typeof def.properties === 'object') {
        result[tableName] = Object.keys(def.properties);
      }
    }
  }
  return result;
}

export async function verifySupabaseConnectionAndSchema(): Promise<SupabaseVerificationReport> {
  const env = getSupabaseEnvStatus();
  if (!env.configured) {
    return {
      configured: false,
      connected: false,
      allTablesPresent: false,
      tables: REQUIRED_TABLES.map((table) => ({
        table,
        exists: false,
        columns: [],
        rowCountSample: 0,
        error: 'Supabase environment variables are not configured.',
      })),
      reason:
        'SUPABASE_URL and/or SUPABASE_SECRET_KEY are not set in environment variables. Using localStorage fallback.',
    };
  }

  const admin = getServerSupabaseAdmin();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim() ?? '';
  if (!admin || !secretKey) {
    return {
      configured: false,
      connected: false,
      allTablesPresent: false,
      tables: [],
      reason: 'Supabase client could not be initialized from environment variables.',
    };
  }

  let openApiColumns: Record<string, string[]> = {};
  try {
    openApiColumns = await fetchPostgrestColumns(env.url, secretKey);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach Supabase PostgREST endpoint.';
    return {
      configured: true,
      connected: false,
      allTablesPresent: false,
      tables: REQUIRED_TABLES.map((table) => ({
        table,
        exists: false,
        columns: [],
        rowCountSample: 0,
        error: message,
      })),
      reason: message,
    };
  }

  const tableResults: TableInspectionResult[] = [];
  for (const table of REQUIRED_TABLES) {
    const { data, count, error } = await admin
      .from(table)
      .select('*', { count: 'exact' })
      .limit(1);
    if (error) {
      const hintSuffix = error.hint ? ` (${error.hint})` : '';
      tableResults.push({
        table,
        exists: false,
        columns: openApiColumns[table] ?? [],
        rowCountSample: 0,
        error: `${error.message}${hintSuffix}`,
      });
    } else {
      const sampleCols =
        Array.isArray(data) && data.length > 0 && typeof data[0] === 'object' && data[0] !== null
          ? Object.keys(data[0] as Record<string, unknown>)
          : [];
      const columns = openApiColumns[table]?.length ? openApiColumns[table] : sampleCols;
      tableResults.push({
        table,
        exists: true,
        columns,
        rowCountSample: typeof count === 'number' ? count : Array.isArray(data) ? data.length : 0,
        error: null,
      });
    }
  }

  const allTablesPresent = tableResults.every((t) => t.exists);
  const anyConnected = tableResults.some((t) => t.exists);

  return {
    configured: true,
    connected: anyConnected,
    allTablesPresent,
    tables: tableResults,
    reason: allTablesPresent
      ? 'Verified real read connection to all 6 Supabase tables.'
      : tableResults[0]?.error ||
        'Reached Supabase endpoint, but one or more required tables could not be read.',
  };
}

type RowRecord = Record<string, unknown>;

function pickString(row: RowRecord, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === 'string' && val.trim().length > 0) return val;
  }
  return fallback;
}

function pickNumber(row: RowRecord, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === 'number' && !Number.isNaN(val)) return val;
    if (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val))) {
      return Number(val);
    }
  }
  return fallback;
}

function pickBool(row: RowRecord, keys: string[], fallback = false): boolean {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === 'boolean') return val;
  }
  return fallback;
}

function buildColumnPicker(columns: string[]) {
  const set = new Set(columns);
  return (candidates: string[]) => candidates.find((c) => set.has(c));
}

function formatSlotDateTime(
  startsAtRaw: string,
  durationMins: number,
  fallbackDateLabel = 'Upcoming',
  fallbackTimeLabel = '17:00 – 18:00'
) {
  if (!startsAtRaw) {
    return {
      dateISO: '2026-12-16',
      dateLabel: fallbackDateLabel,
      timeLabel: fallbackTimeLabel,
    };
  }
  const start = new Date(startsAtRaw);
  if (Number.isNaN(start.getTime())) {
    return {
      dateISO: startsAtRaw.slice(0, 10) || '2026-12-16',
      dateLabel: fallbackDateLabel,
      timeLabel: fallbackTimeLabel,
    };
  }

  const end = new Date(start.getTime() + durationMins * 60 * 1000);
  const dateISO = start.toISOString().slice(0, 10);
  const dateLabel = start.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
  });
  const fmt = (d: Date) =>
    d.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

  return {
    dateISO,
    dateLabel,
    timeLabel: `${fmt(start)} – ${fmt(end)}`,
  };
}

function formatReadableDate(isoOrLabel: string): string {
  if (!isoOrLabel) return 'Dec 15, 2026';
  const parsed = new Date(isoOrLabel);
  if (Number.isNaN(parsed.getTime())) return isoOrLabel;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

function normalizeBookingStatus(raw: string): 'Upcoming' | 'Completed' | 'Cancelled' {
  const lower = raw.trim().toLowerCase();
  if (lower === 'completed') return 'Completed';
  if (lower === 'cancelled' || lower === 'canceled') return 'Cancelled';
  return 'Upcoming';
}

function normalizeTxnType(raw: string, amount: number): 'Grant' | 'Earned' | 'Spent' | 'Refund' {
  const lower = raw.trim().toLowerCase();
  if (lower.includes('refund')) return 'Refund';
  if (lower.includes('earn') || lower.includes('credit')) return 'Earned';
  if (lower.includes('grant') || lower.includes('start')) return 'Grant';
  if (lower.includes('spent') || lower.includes('spend') || lower.includes('debit') || lower.includes('book')) {
    return 'Spent';
  }
  return amount >= 0 ? 'Earned' : 'Spent';
}

async function getSchemaColumnsMap(admin: SupabaseClient): Promise<Record<string, string[]>> {
  const env = getSupabaseEnvStatus();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim() ?? '';
  if (!env.configured || !secretKey) return {};
  try {
    return await fetchPostgrestColumns(env.url, secretKey);
  } catch {
    const map: Record<string, string[]> = {};
    for (const table of REQUIRED_TABLES) {
      const { data } = await admin.from(table).select('*').limit(1);
      if (Array.isArray(data) && data.length > 0 && data[0] && typeof data[0] === 'object') {
        map[table] = Object.keys(data[0] as RowRecord);
      }
    }
    return map;
  }
}

const learnerLocks = new Map<string, Promise<unknown>>();

async function withLearnerLock<T>(learnerId: string, task: () => Promise<T>): Promise<T> {
  const previous = learnerLocks.get(learnerId) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => gate);
  learnerLocks.set(learnerId, chained);

  await previous;
  try {
    return await task();
  } finally {
    release();
    if (learnerLocks.get(learnerId) === chained) {
      learnerLocks.delete(learnerId);
    }
  }
}

function buildFutureSlotIso(dateISO: string, timeLabel: string): string {
  const startPart = timeLabel.split('–')[0]?.trim() ?? '17:00';
  const [hourStr, minStr] = startPart.split(':');
  const hour = Number.parseInt(hourStr ?? '17', 10);
  const minute = Number.parseInt(minStr ?? '0', 10);
  const baseDay = Number.parseInt(dateISO.split('-')[2] ?? '16', 10);
  const dayOffset = Number.isFinite(baseDay) ? Math.max(1, Math.min(7, baseDay - 15)) : 1;

  const target = new Date();
  target.setDate(target.getDate() + dayOffset);
  target.setHours(Number.isFinite(hour) ? hour : 17, Number.isFinite(minute) ? minute : 0, 0, 0);
  if (target.getTime() <= Date.now()) {
    target.setDate(target.getDate() + 1);
  }
  return target.toISOString();
}

let seedInFlight: Promise<void> | null = null;

export async function ensureInitialSupabaseOffersSeeded(admin: SupabaseClient): Promise<void> {
  if (seedInFlight) {
    await seedInFlight;
    return;
  }

  seedInFlight = (async () => {
    const { count, error: countErr } = await admin
      .from('skill_offers')
      .select('id', { count: 'exact', head: true });
    if (countErr || (typeof count === 'number' && count > 0)) {
      return;
    }

    const { data: membersRows, error: membersErr } = await admin
      .from('members')
      .select('id, name');
    if (membersErr || !membersRows || membersRows.length === 0) {
      return;
    }

    const memberUuidByFirstName = new Map<string, string>();
    for (const m of membersRows as RowRecord[]) {
      const id = pickString(m, ['id']);
      const firstName = pickString(m, ['name']).split(' ')[0].toLowerCase();
      if (id && firstName) {
        memberUuidByFirstName.set(firstName, id);
      }
    }

    for (const offer of INITIAL_MARKETPLACE_OFFERS) {
      const mentorUuid = memberUuidByFirstName.get(offer.mentorId.toLowerCase());
      if (!mentorUuid) continue;

      const { data: insertedOffer, error: offerErr } = await admin
        .from('skill_offers')
        .insert({
          mentor_id: mentorUuid,
          title: offer.title,
          category: offer.category,
          level: offer.level,
          duration: offer.durationMins,
          credit_cost: offer.creditCost,
          average_rating: offer.rating,
          is_active: true,
        })
        .select('id')
        .single();

      if (offerErr || !insertedOffer) continue;
      const insertedOfferId = pickString(insertedOffer as RowRecord, ['id']);

      if (offer.availableSlots.length > 0 && insertedOfferId) {
        const slotRows = offer.availableSlots.map((slot) => ({
          offer_id: insertedOfferId,
          starts_at: buildFutureSlotIso(slot.dateISO, slot.timeLabel),
          is_booked: false,
        }));
        await admin.from('time_slots').insert(slotRows);
      }
    }
  })().finally(() => {
    seedInFlight = null;
  });

  await seedInFlight;
}

export async function loadSkillSwapFromSupabase() {
  const admin = getServerSupabaseAdmin();
  if (!admin) {
    return { configured: false as const };
  }

  await ensureInitialSupabaseOffersSeeded(admin);

  const [membersRes, offersRes, slotsRes, bookingsRes, txnsRes, ratingsRes] = await Promise.all([
    admin.from('members').select('*').order('created_at', { ascending: true }),
    admin.from('skill_offers').select('*').order('created_at', { ascending: true }),
    admin.from('time_slots').select('*').order('starts_at', { ascending: true }),
    admin.from('bookings').select('*').order('created_at', { ascending: false }),
    admin.from('wallet_transactions').select('*').order('created_at', { ascending: true }),
    admin.from('ratings').select('*').order('created_at', { ascending: false }),
  ]);

  if (
    membersRes.error ||
    offersRes.error ||
    slotsRes.error ||
    bookingsRes.error ||
    txnsRes.error ||
    ratingsRes.error
  ) {
    const errMsg =
      membersRes.error?.message ||
      offersRes.error?.message ||
      slotsRes.error?.message ||
      bookingsRes.error?.message ||
      txnsRes.error?.message ||
      ratingsRes.error?.message ||
      'Supabase read error';
    throw new Error(errMsg);
  }

  const membersRaw = (membersRes.data ?? []) as RowRecord[];
  const offersRaw = (offersRes.data ?? []) as RowRecord[];
  const slotsRaw = (slotsRes.data ?? []) as RowRecord[];
  const bookingsRaw = (bookingsRes.data ?? []) as RowRecord[];
  const txnsRaw = (txnsRes.data ?? []) as RowRecord[];
  const ratingsRaw = (ratingsRes.data ?? []) as RowRecord[];

  const memberNameById = new Map<string, string>();
  const memberDeptById = new Map<string, string>();
  for (const m of membersRaw) {
    const id = pickString(m, ['id', 'member_id']);
    const fullName = pickString(m, ['full_name', 'name'], id);
    const dept = pickString(m, ['department', 'dept'], 'Campus Commons');
    memberNameById.set(id, fullName);
    memberDeptById.set(id, dept);
  }

  // Group slots by offer_id
  const slotsByOfferId = new Map<string, RowRecord[]>();
  const slotById = new Map<string, RowRecord>();
  for (const s of slotsRaw) {
    const sId = pickString(s, ['id', 'slot_id']);
    const offerId = pickString(s, ['offer_id', 'skill_offer_id']);
    slotById.set(sId, s);
    const list = slotsByOfferId.get(offerId) ?? [];
    list.push(s);
    slotsByOfferId.set(offerId, list);
  }

  // Group ratings by offer_id and booking_id
  const ratingsByOfferId = new Map<string, number[]>();
  const ratedBookingIds = new Set<string>();
  for (const r of ratingsRaw) {
    const oId = pickString(r, ['offer_id', 'skill_offer_id']);
    const bId = pickString(r, ['booking_id']);
    const score = pickNumber(r, ['score', 'rating', 'stars'], 0);
    if (bId) ratedBookingIds.add(bId);
    if (oId && score > 0) {
      const list = ratingsByOfferId.get(oId) ?? [];
      list.push(score);
      ratingsByOfferId.set(oId, list);
    }
  }

  const offerInfoById = new Map<
    string,
    {
      title: string;
      category: string;
      mentorId: string;
      mentorName: string;
      creditCost: number;
      durationMins: 30 | 60;
      format: string;
    }
  >();

  const templateByTitle = new Map(
    INITIAL_MARKETPLACE_OFFERS.map((item) => [item.title.toLowerCase(), item])
  );

  const skillOffers = offersRaw.map((o) => {
    const id = pickString(o, ['id', 'offer_id']);
    const title = pickString(o, ['title', 'skill_title', 'name']);
    const template = templateByTitle.get(title.toLowerCase());
    const mentorId = pickString(o, ['mentor_id', 'member_id']);
    const mentorName = pickString(
      o,
      ['mentor_name'],
      template?.mentorName ?? memberNameById.get(mentorId) ?? mentorId
    );
    const category = pickString(o, ['category'], template?.category ?? 'Programming');
    const durationMins: 30 | 60 =
      pickNumber(o, ['duration_mins', 'duration_minutes', 'duration'], template?.durationMins ?? 60) === 30
        ? 30
        : 60;
    const creditCost = pickNumber(o, ['credit_cost', 'credits'], template?.creditCost ?? 2);
    const format = pickString(o, ['format', 'mode'], template?.format ?? 'Hybrid');

    offerInfoById.set(id, {
      title,
      category,
      mentorId,
      mentorName,
      creditCost,
      durationMins,
      format,
    });

    const nowMs = Date.now();
    const rawSlots = slotsByOfferId.get(id) ?? [];
    const availableSlots = rawSlots
      .filter((s) => {
        const booked = pickBool(s, ['is_booked', 'booked'], false);
        const status = pickString(s, ['status'], 'Available').toLowerCase();
        const startsAt = pickString(s, ['starts_at', 'slot_date', 'date_iso', 'date']);
        const parsedMs = startsAt ? new Date(startsAt).getTime() : NaN;
        const isInPast = !Number.isNaN(parsedMs) && parsedMs <= nowMs;
        return !booked && status !== 'booked' && status !== 'full' && !isInPast;
      })
      .map((s) => {
        const startsAt = pickString(s, ['starts_at', 'slot_date', 'date_iso', 'date']);
        const formatted = formatSlotDateTime(
          startsAt,
          durationMins,
          pickString(s, ['date_label'], 'Upcoming'),
          pickString(s, ['time_label', 'slot_time', 'time_range'], '17:00 – 18:00')
        );
        return {
          id: pickString(s, ['id', 'slot_id']),
          dateISO: formatted.dateISO,
          dateLabel: formatted.dateLabel,
          timeLabel: formatted.timeLabel,
          isBooked: false,
        };
      });

    const offerRatings = ratingsByOfferId.get(id) ?? [];
    const computedAvg =
      offerRatings.length > 0
        ? Number((offerRatings.reduce((a, b) => a + b, 0) / offerRatings.length).toFixed(1))
        : pickNumber(o, ['average_rating', 'rating'], template?.rating ?? 4.8);

    const isActive = pickBool(o, ['is_active'], true);
    const explicitStatus = pickString(o, ['status'], '');
    const normalizedStatus = !isActive
      ? 'Paused'
      : availableSlots.length === 0
      ? 'Full'
      : explicitStatus || 'Active';

    return {
      id,
      title,
      category,
      mentorId,
      mentorName,
      mentorDepartment: pickString(
        o,
        ['mentor_department', 'department'],
        template?.mentorDepartment ?? memberDeptById.get(mentorId) ?? 'Campus Commons'
      ),
      level: pickString(o, ['level', 'difficulty'], template?.level ?? 'Beginner'),
      durationMins,
      creditCost,
      rating: computedAvg,
      ratingCount: offerRatings.length || pickNumber(o, ['rating_count'], template?.ratingCount ?? 0),
      status: normalizedStatus,
      format,
      summary: pickString(
        o,
        ['summary', 'description'],
        template?.summary ??
          `Interactive ${durationMins}-minute ${category.toLowerCase()} peer session led by ${mentorName}.`
      ),
      topics: Array.isArray(o.topics) ? (o.topics as string[]) : template?.topics ?? [],
      imageUrl: pickString(o, ['image_url'], template?.imageUrl ?? ''),
      availableSlots,
    };
  });

  // Derive wallet balances strictly from starting_credits + SUM(wallet_transactions.amount)
  const wallets: Record<
    string,
    {
      memberId: string;
      balance: number;
      startingBalance: number;
      pendingEscrow: number;
      totalEarned: number;
      totalSpent: number;
    }
  > = {};

  for (const m of membersRaw) {
    const id = pickString(m, ['id', 'member_id']);
    const startingBalance = pickNumber(m, ['starting_credits', 'starting_balance', 'initial_credits'], 10);
    wallets[id] = {
      memberId: id,
      balance: startingBalance,
      startingBalance,
      pendingEscrow: 0,
      totalEarned: 0,
      totalSpent: 0,
    };
  }

  const runningBalances: Record<string, number> = {};
  for (const [id, w] of Object.entries(wallets)) {
    runningBalances[id] = w.startingBalance;
  }

  // Chronological pass for running balances
  const transactionsChronological = txnsRaw.map((t) => {
    const memberId = pickString(t, ['member_id']);
    const bookingId = pickString(t, ['booking_id']);
    const amount = pickNumber(t, ['amount', 'credit_delta', 'credits'], 0);
    const rawType = pickString(t, ['transaction_type', 'type'], '');
    const type = normalizeTxnType(rawType, amount);

    if (wallets[memberId]) {
      runningBalances[memberId] = (runningBalances[memberId] ?? 10) + amount;
      wallets[memberId].balance += amount;
      if (type === 'Earned') wallets[memberId].totalEarned += Math.abs(amount);
      if (type === 'Spent') wallets[memberId].totalSpent += Math.abs(amount);
      if (type === 'Refund') {
        wallets[memberId].totalSpent = Math.max(0, wallets[memberId].totalSpent - Math.abs(amount));
      }
    }

    return {
      id: pickString(t, ['id', 'transaction_id']),
      memberId,
      bookingId: bookingId || undefined,
      dateLabel: formatReadableDate(pickString(t, ['date_label', 'created_at'], 'Dec 15, 2026')),
      description: pickString(t, ['description', 'note'], 'Credit transaction'),
      counterparty: pickString(t, ['counterparty'], 'SkillSwap Commons'),
      category: pickString(t, ['category'], 'Programming'),
      type,
      amount,
      balanceAfter: runningBalances[memberId] ?? 10,
    };
  });

  // Return newest transactions first for ledger display
  const transactions = [...transactionsChronological].reverse();

  const bookings = bookingsRaw.map((b) => {
    const id = pickString(b, ['id', 'booking_id']);
    const learnerId = pickString(b, ['learner_id', 'member_id', 'student_id']);
    const offerId = pickString(b, ['offer_id', 'skill_offer_id']);
    const slotId = pickString(b, ['slot_id', 'time_slot_id']);
    const offerInfo = offerInfoById.get(offerId);
    const mentorId = pickString(b, ['mentor_id'], offerInfo?.mentorId ?? '');
    const slotRow = slotById.get(slotId);
    const startsAt = slotRow ? pickString(slotRow, ['starts_at', 'slot_date', 'date']) : '';
    const formattedSlot = formatSlotDateTime(
      startsAt,
      offerInfo?.durationMins ?? 60,
      slotRow ? pickString(slotRow, ['date_label'], 'Upcoming') : 'Upcoming',
      slotRow ? pickString(slotRow, ['time_label', 'slot_time'], '17:00 – 18:00') : '17:00 – 18:00'
    );

    return {
      id,
      offerId,
      slotId,
      learnerId,
      mentorId,
      learnerName: memberNameById.get(learnerId) ?? learnerId,
      mentorName: memberNameById.get(mentorId) ?? offerInfo?.mentorName ?? mentorId,
      skillTitle: pickString(b, ['skill_title'], offerInfo?.title ?? 'Skill Session'),
      category: pickString(b, ['category'], offerInfo?.category ?? 'Programming'),
      dateLabel: pickString(b, ['date_label'], formattedSlot.dateLabel),
      timeLabel: pickString(b, ['time_label'], formattedSlot.timeLabel),
      location: pickString(
        b,
        ['location'],
        offerInfo?.format === 'Online' ? 'Online Video Room' : 'Campus Innovation Studio'
      ),
      creditCost: pickNumber(b, ['credit_cost', 'credits'], offerInfo?.creditCost ?? 2),
      status: normalizeBookingStatus(pickString(b, ['status'], 'Booked')),
      notes: pickString(
        b,
        ['notes'],
        `${offerInfo?.durationMins ?? 60}-minute peer learning session.`
      ),
      rated: ratedBookingIds.has(id),
    };
  });

  const ratings = ratingsRaw.map((r) => {
    const offerId = pickString(r, ['offer_id', 'skill_offer_id']);
    const offerInfo = offerInfoById.get(offerId);
    return {
      id: pickString(r, ['id', 'rating_id']),
      bookingId: pickString(r, ['booking_id']),
      offerId,
      memberId: pickString(r, ['mentor_id', 'member_id', 'ratee_id'], offerInfo?.mentorId ?? ''),
      fromMemberId: pickString(r, ['learner_id', 'from_member_id', 'rater_id']),
      skillTitle: pickString(r, ['skill_title'], offerInfo?.title ?? 'Peer Session'),
      score: pickNumber(r, ['score', 'rating', 'stars'], 5),
      comment: pickString(r, ['comment', 'review'], ''),
      dateLabel: formatReadableDate(pickString(r, ['date_label', 'created_at'], 'Dec 15, 2026')),
    };
  });

  const members = membersRaw.map((m, idx) => {
    const id = pickString(m, ['id', 'member_id']);
    const fullName = pickString(m, ['full_name', 'name'], id);
    const shortName = pickString(m, ['name'], fullName).split(' ')[0];
    return {
      id,
      name: shortName,
      fullName,
      department: pickString(m, ['department'], 'Computer Science'),
      year: pickString(m, ['year'], 'Undergraduate'),
      startingCredits: pickNumber(m, ['starting_credits', 'starting_balance', 'initial_credits'], 10),
      initials: pickString(
        m,
        ['initials'],
        fullName
          .split(' ')
          .filter(Boolean)
          .map((p) => p[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      ),
      accentTone:
        pickString(m, ['accent_tone'], idx % 2 === 1 ? 'purple' : 'blue') === 'purple'
          ? ('purple' as const)
          : ('blue' as const),
    };
  });

  return {
    configured: true as const,
    members,
    skillOffers,
    wallets,
    transactions,
    bookings,
    ratings,
  };
}

function parseSlotStartMs(row: RowRecord): number | null {
  const startsAt = pickString(row, ['starts_at', 'slot_date', 'date_iso', 'date']);
  if (!startsAt) return null;
  const parsed = new Date(startsAt).getTime();
  return Number.isNaN(parsed) ? null : parsed;
}

export async function createSupabaseBooking(input: {
  learnerId: string;
  offerId: string;
  slotId: string;
  notes?: string;
}) {
  const admin = getServerSupabaseAdmin();
  if (!admin) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }

  return withLearnerLock(input.learnerId, async () => {
    const schema = await getSchemaColumnsMap(admin);
    const slotPicker = buildColumnPicker(schema.time_slots ?? []);
    const bookingPicker = buildColumnPicker(schema.bookings ?? []);
    const txnPicker = buildColumnPicker(schema.wallet_transactions ?? []);

    const [offerRes, slotRes, memberRes, txnsRes, activeBookingsRes, allOffersRes] =
      await Promise.all([
        admin.from('skill_offers').select('*').eq('id', input.offerId).single(),
        admin.from('time_slots').select('*').eq('id', input.slotId).single(),
        admin.from('members').select('*').eq('id', input.learnerId).single(),
        admin.from('wallet_transactions').select('*').eq('member_id', input.learnerId),
        admin.from('bookings').select('*').in('status', ['Booked', 'Upcoming', 'Confirmed']),
        admin.from('skill_offers').select('id, mentor_id, duration, title, category, credit_cost'),
      ]);

    if (offerRes.error || !offerRes.data) throw new Error('OFFER_NOT_FOUND');
    if (slotRes.error || !slotRes.data) throw new Error('SLOT_NOT_FOUND');
    if (memberRes.error || !memberRes.data) throw new Error('MEMBER_NOT_FOUND');

    const offer = offerRes.data as RowRecord;
    const slot = slotRes.data as RowRecord;
    const member = memberRes.data as RowRecord;

    const offerSlotId = pickString(slot, ['offer_id', 'skill_offer_id']);
    if (offerSlotId && offerSlotId !== input.offerId) {
      throw new Error('SLOT_NOT_FOUND');
    }

    // 1. Prevent self-booking
    const mentorId = pickString(offer, ['mentor_id', 'member_id']);
    if (mentorId === input.learnerId) {
      throw new Error('SELF_BOOKING_FORBIDDEN');
    }

    // 2. Prevent booking a slot in the past
    const targetStartMs = parseSlotStartMs(slot);
    if (targetStartMs !== null && targetStartMs <= Date.now()) {
      throw new Error('SLOT_IN_PAST');
    }

    // 3. Prevent booking an already booked slot
    const bookedCol = slotPicker(['is_booked', 'booked']) ?? 'is_booked';
    if (pickBool(slot, [bookedCol], false)) {
      throw new Error('SLOT_ALREADY_BOOKED');
    }

    const activeBookings = (activeBookingsRes.data ?? []) as RowRecord[];
    if (
      activeBookings.some((b) => pickString(b, ['slot_id', 'time_slot_id']) === input.slotId)
    ) {
      throw new Error('SLOT_ALREADY_BOOKED');
    }

    // 4. Prevent exceeding 3 active bookings per learner
    const learnerActiveBookings = activeBookings.filter(
      (b) => pickString(b, ['learner_id', 'student_id', 'member_id']) === input.learnerId
    );
    if (learnerActiveBookings.length >= 3) {
      throw new Error('MAX_ACTIVE_BOOKINGS_REACHED');
    }

    // 5. Prevent overlapping active bookings on the learner's schedule
    const offerMap = new Map<string, RowRecord>();
    for (const o of (allOffersRes.data ?? []) as RowRecord[]) {
      offerMap.set(pickString(o, ['id']), o);
    }

    const memberScheduleBookings = activeBookings.filter((b) => {
      const bLearner = pickString(b, ['learner_id', 'student_id', 'member_id']);
      const bOffer = offerMap.get(pickString(b, ['offer_id', 'skill_offer_id']));
      const bMentor = bOffer ? pickString(bOffer, ['mentor_id', 'member_id']) : '';
      return bLearner === input.learnerId || bMentor === input.learnerId;
    });

    if (targetStartMs !== null && memberScheduleBookings.length > 0) {
      const targetDurationMins =
        pickNumber(offer, ['duration_mins', 'duration_minutes', 'duration'], 60) === 30 ? 30 : 60;
      const targetEndMs = targetStartMs + targetDurationMins * 60_000;

      const slotIdsToCheck = memberScheduleBookings
        .map((b) => pickString(b, ['slot_id', 'time_slot_id']))
        .filter(Boolean);

      if (slotIdsToCheck.length > 0) {
        const { data: existingSlots } = await admin
          .from('time_slots')
          .select('*')
          .in('id', slotIdsToCheck);

        const slotLookup = new Map<string, RowRecord>();
        for (const s of (existingSlots ?? []) as RowRecord[]) {
          slotLookup.set(pickString(s, ['id']), s);
        }

        for (const existing of memberScheduleBookings) {
          const exSlot = slotLookup.get(pickString(existing, ['slot_id', 'time_slot_id']));
          if (!exSlot) continue;
          const exStartMs = parseSlotStartMs(exSlot);
          if (exStartMs === null) continue;
          const exOffer = offerMap.get(pickString(existing, ['offer_id', 'skill_offer_id']));
          const exDurationMins = exOffer
            ? pickNumber(exOffer, ['duration_mins', 'duration_minutes', 'duration'], 60) === 30
              ? 30
              : 60
            : 60;
          const exEndMs = exStartMs + exDurationMins * 60_000;

          if (exStartMs < targetEndMs && targetStartMs < exEndMs) {
            throw new Error('BOOKING_TIME_OVERLAP');
          }
        }
      }
    }

    // 6. Prevent booking with insufficient credits
    const creditCost = pickNumber(offer, ['credit_cost', 'credits'], 0);
    const startingCredits = pickNumber(
      member,
      ['starting_credits', 'starting_balance', 'initial_credits'],
      10
    );
    const txnSum = ((txnsRes.data ?? []) as RowRecord[]).reduce(
      (sum, t) => sum + pickNumber(t, ['amount', 'credit_delta', 'credits'], 0),
      0
    );
    const currentBalance = startingCredits + txnSum;

    if (currentBalance < creditCost) {
      throw new Error('INSUFFICIENT_CREDITS');
    }

    // 7. Atomic conditional slot lock
    const slotStatusCol = slotPicker(['status']);
    const slotUpdatePayload: RowRecord = { [bookedCol]: true };
    if (slotStatusCol) slotUpdatePayload[slotStatusCol] = 'Booked';

    const { data: lockedSlots, error: lockError } = await admin
      .from('time_slots')
      .update(slotUpdatePayload)
      .eq('id', input.slotId)
      .eq(bookedCol, false)
      .select();

    if (lockError || !lockedSlots || lockedSlots.length === 0) {
      throw new Error('SLOT_ALREADY_BOOKED');
    }

    const rollbackSlot = async () => {
      const unlockPayload: RowRecord = { [bookedCol]: false };
      if (slotStatusCol) unlockPayload[slotStatusCol] = 'Available';
      await admin.from('time_slots').update(unlockPayload).eq('id', input.slotId);
    };

    // 8. Insert booking (generates unique UUID)
    const bookingPayload: RowRecord = {};
    const learnerCol = bookingPicker(['learner_id', 'student_id', 'member_id']) ?? 'learner_id';
    const mentorCol = bookingPicker(['mentor_id']);
    const offerCol = bookingPicker(['offer_id', 'skill_offer_id']) ?? 'offer_id';
    const slotIdCol = bookingPicker(['slot_id', 'time_slot_id']) ?? 'slot_id';
    const costCol = bookingPicker(['credit_cost', 'credits']);
    const statusCol = bookingPicker(['status']) ?? 'status';
    const notesCol = bookingPicker(['notes']);

    bookingPayload[learnerCol] = input.learnerId;
    if (mentorCol) bookingPayload[mentorCol] = mentorId;
    bookingPayload[offerCol] = input.offerId;
    bookingPayload[slotIdCol] = input.slotId;
    if (costCol) bookingPayload[costCol] = creditCost;
    bookingPayload[statusCol] = 'Booked';
    if (notesCol && input.notes) bookingPayload[notesCol] = input.notes;

    const { data: createdBooking, error: bookingError } = await admin
      .from('bookings')
      .insert(bookingPayload)
      .select()
      .single();

    if (bookingError || !createdBooking) {
      await rollbackSlot();
      throw new Error('SLOT_ALREADY_BOOKED');
    }

    const createdId = pickString(createdBooking as RowRecord, ['id', 'booking_id']);

    // Post-insert check for active booking cap & wallet balance race guard
    const { data: verifyActiveRows } = await admin
      .from('bookings')
      .select('id')
      .eq(learnerCol, input.learnerId)
      .in('status', ['Booked', 'Upcoming', 'Confirmed']);
    if (Array.isArray(verifyActiveRows) && verifyActiveRows.length > 3) {
      await admin.from('bookings').delete().eq('id', createdId);
      await rollbackSlot();
      throw new Error('MAX_ACTIVE_BOOKINGS_REACHED');
    }

    // 9. Insert wallet debit transaction
    const txnPayload: RowRecord = {};
    const txnMemberCol = txnPicker(['member_id']) ?? 'member_id';
    const txnAmountCol = txnPicker(['amount', 'credit_delta', 'credits']) ?? 'amount';
    const txnTypeCol = txnPicker(['transaction_type', 'type']) ?? 'transaction_type';
    const txnDescCol = txnPicker(['description', 'note']) ?? 'description';
    const txnBookingCol = txnPicker(['booking_id']);

    txnPayload[txnMemberCol] = input.learnerId;
    txnPayload[txnAmountCol] = -creditCost;
    txnPayload[txnTypeCol] = 'booking';
    txnPayload[txnDescCol] = `Booked: ${pickString(offer, ['title', 'skill_title'], 'Skill Session')}`;
    if (txnBookingCol) {
      txnPayload[txnBookingCol] = createdId;
    }

    const { error: txnError } = await admin.from('wallet_transactions').insert(txnPayload);
    if (txnError) {
      await admin.from('bookings').delete().eq('id', createdId);
      await rollbackSlot();
      throw new Error('WALLET_UPDATE_FAILED');
    }

    const durationMins: 30 | 60 =
      pickNumber(offer, ['duration_mins', 'duration_minutes', 'duration'], 60) === 30 ? 30 : 60;
    const formattedSlot = formatSlotDateTime(
      pickString(slot, ['starts_at', 'slot_date', 'date']),
      durationMins
    );
    const offerTitle = pickString(offer, ['title', 'skill_title'], 'Skill Session');
    const offerCat = pickString(offer, ['category'], 'Programming');

    return {
      id: createdId,
      offerId: input.offerId,
      slotId: input.slotId,
      learnerId: input.learnerId,
      mentorId,
      learnerName: pickString(member, ['full_name', 'name'], input.learnerId),
      mentorName: mentorId,
      skillTitle: offerTitle,
      category: offerCat,
      dateLabel: formattedSlot.dateLabel,
      timeLabel: formattedSlot.timeLabel,
      location: 'Campus Innovation Studio',
      creditCost,
      status: 'Upcoming' as const,
      notes: input.notes?.trim() || `${durationMins}-minute peer learning session.`,
      rated: false,
    };
  });
}

export async function cancelSupabaseBooking(bookingId: string, memberId: string) {
  const admin = getServerSupabaseAdmin();
  if (!admin) throw new Error('SUPABASE_NOT_CONFIGURED');

  const schema = await getSchemaColumnsMap(admin);
  const slotPicker = buildColumnPicker(schema.time_slots ?? []);
  const txnPicker = buildColumnPicker(schema.wallet_transactions ?? []);

  const { data: bookingRaw, error: fetchErr } = await admin
    .from('bookings')
    .select('*')
    .eq('id', bookingId)
    .single();

  if (fetchErr || !bookingRaw) throw new Error('BOOKING_NOT_FOUND');
  const booking = bookingRaw as RowRecord;

  const learnerId = pickString(booking, ['learner_id', 'student_id', 'member_id']);
  if (learnerId !== memberId) throw new Error('UNAUTHORIZED_CANCELLATION');

  const status = pickString(booking, ['status']);
  if (!['Booked', 'Upcoming', 'Confirmed'].includes(status)) {
    throw new Error('BOOKING_NOT_CANCELLABLE');
  }

  // Atomic conditional transition so refund cannot be issued twice
  const { data: updatedRows, error: updateErr } = await admin
    .from('bookings')
    .update({ status: 'Cancelled' })
    .eq('id', bookingId)
    .eq('status', status)
    .select();

  if (updateErr || !updatedRows || updatedRows.length === 0) {
    throw new Error('BOOKING_NOT_CANCELLABLE');
  }

  const offerId = pickString(booking, ['offer_id', 'skill_offer_id']);
  let creditCost = pickNumber(booking, ['credit_cost', 'credits'], 0);
  if (!creditCost && offerId) {
    const { data: offerRow } = await admin
      .from('skill_offers')
      .select('*')
      .eq('id', offerId)
      .single();
    if (offerRow) {
      creditCost = pickNumber(offerRow as RowRecord, ['credit_cost', 'credits'], 2);
    }
  }
  if (!creditCost) creditCost = 2;

  const slotId = pickString(booking, ['slot_id', 'time_slot_id']);
  if (slotId) {
    const { data: oldSlot } = await admin
      .from('time_slots')
      .select('offer_id, starts_at')
      .eq('id', slotId)
      .single();

    if (oldSlot) {
      const startsAt = pickString(oldSlot as RowRecord, ['starts_at']);
      const startsMs = startsAt ? new Date(startsAt).getTime() : NaN;
      if (offerId && startsAt && (Number.isNaN(startsMs) || startsMs > Date.now())) {
        await admin.from('time_slots').insert({
          offer_id: offerId,
          starts_at: startsAt,
          is_booked: false,
        });
      }
    }
  }

  const txnPayload: RowRecord = {};
  txnPayload[txnPicker(['member_id']) ?? 'member_id'] = learnerId;
  txnPayload[txnPicker(['amount', 'credit_delta', 'credits']) ?? 'amount'] = creditCost;
  txnPayload[txnPicker(['transaction_type', 'type']) ?? 'transaction_type'] = 'refund';
  txnPayload[txnPicker(['description', 'note']) ?? 'description'] = 'Cancellation Credit Refund';
  const txnBookingCol = txnPicker(['booking_id']);
  if (txnBookingCol) txnPayload[txnBookingCol] = bookingId;

  const { error: refundErr } = await admin.from('wallet_transactions').insert(txnPayload);
  if (refundErr) {
    throw new Error('REFUND_TRANSACTION_FAILED');
  }

  return updatedRows[0];
}

export async function completeSupabaseBooking(bookingId: string, mentorId: string) {
  const admin = getServerSupabaseAdmin();
  if (!admin) throw new Error('SUPABASE_NOT_CONFIGURED');

  const schema = await getSchemaColumnsMap(admin);
  const txnPicker = buildColumnPicker(schema.wallet_transactions ?? []);

  const { data: bookingRaw, error: fetchErr } = await admin
    .from('bookings')
    .select('*')
    .eq('id', bookingId)
    .single();

  if (fetchErr || !bookingRaw) throw new Error('BOOKING_NOT_FOUND');
  const booking = bookingRaw as RowRecord;

  const offerId = pickString(booking, ['offer_id', 'skill_offer_id']);
  let offerRow: RowRecord | null = null;
  if (offerId) {
    const { data: fetchedOffer } = await admin
      .from('skill_offers')
      .select('*')
      .eq('id', offerId)
      .single();
    if (fetchedOffer) offerRow = fetchedOffer as RowRecord;
  }

  const bookingMentorId =
    pickString(booking, ['mentor_id']) ||
    (offerRow ? pickString(offerRow, ['mentor_id', 'member_id']) : '');

  if (bookingMentorId !== mentorId) throw new Error('UNAUTHORIZED_COMPLETION');

  const status = pickString(booking, ['status']);
  if (!['Booked', 'Upcoming', 'Confirmed'].includes(status)) {
    throw new Error('BOOKING_NOT_COMPLETABLE');
  }

  // Atomic conditional update so mentor earnings cannot be credited twice
  const { data: updatedRows, error: updateErr } = await admin
    .from('bookings')
    .update({ status: 'Completed' })
    .eq('id', bookingId)
    .eq('status', status)
    .select();

  if (updateErr || !updatedRows || updatedRows.length === 0) {
    throw new Error('BOOKING_NOT_COMPLETABLE');
  }

  const creditCost =
    pickNumber(booking, ['credit_cost', 'credits'], 0) ||
    (offerRow ? pickNumber(offerRow, ['credit_cost', 'credits'], 2) : 2);

  const txnPayload: RowRecord = {};
  txnPayload[txnPicker(['member_id']) ?? 'member_id'] = mentorId;
  txnPayload[txnPicker(['amount', 'credit_delta', 'credits']) ?? 'amount'] = creditCost;
  txnPayload[txnPicker(['transaction_type', 'type']) ?? 'transaction_type'] = 'earning';
  txnPayload[txnPicker(['description', 'note']) ?? 'description'] = 'Completed Mentoring Session';
  const txnBookingCol = txnPicker(['booking_id']);
  if (txnBookingCol) txnPayload[txnBookingCol] = bookingId;

  const { error: earnErr } = await admin.from('wallet_transactions').insert(txnPayload);
  if (earnErr) {
    throw new Error('EARNING_TRANSACTION_FAILED');
  }

  return updatedRows[0];
}

export async function submitSupabaseRating(input: {
  bookingId: string;
  learnerId: string;
  score: number;
  comment: string;
}) {
  const admin = getServerSupabaseAdmin();
  if (!admin) throw new Error('SUPABASE_NOT_CONFIGURED');

  if (!Number.isInteger(input.score) || input.score < 1 || input.score > 5) {
    throw new Error('INVALID_SCORE');
  }

  const schema = await getSchemaColumnsMap(admin);
  const ratingPicker = buildColumnPicker(schema.ratings ?? []);

  const { data: bookingRaw, error: fetchErr } = await admin
    .from('bookings')
    .select('*')
    .eq('id', input.bookingId)
    .single();

  if (fetchErr || !bookingRaw) throw new Error('BOOKING_NOT_FOUND');
  const booking = bookingRaw as RowRecord;

  const learnerId = pickString(booking, ['learner_id', 'student_id', 'member_id']);
  if (learnerId !== input.learnerId) throw new Error('UNAUTHORIZED_RATING');

  if (pickString(booking, ['status']) !== 'Completed') {
    throw new Error('SESSION_NOT_COMPLETED');
  }

  const bookingCol = ratingPicker(['booking_id']) ?? 'booking_id';
  const offerCol = ratingPicker(['offer_id', 'skill_offer_id']) ?? 'offer_id';
  const mentorCol = ratingPicker(['mentor_id', 'member_id', 'ratee_id']);
  const learnerCol = ratingPicker(['learner_id', 'from_member_id', 'rater_id']) ?? 'learner_id';
  const scoreCol = ratingPicker(['rating', 'score', 'stars']) ?? 'rating';
  const commentCol = ratingPicker(['review', 'comment']) ?? 'review';

  const { data: existingRatings } = await admin
    .from('ratings')
    .select('id')
    .eq(bookingCol, input.bookingId)
    .limit(1);
  if (Array.isArray(existingRatings) && existingRatings.length > 0) {
    throw new Error('ALREADY_RATED');
  }

  const offerId = pickString(booking, ['offer_id', 'skill_offer_id']);
  let mentorId = pickString(booking, ['mentor_id']);
  if (mentorCol && !mentorId && offerId) {
    const { data: offerRow } = await admin
      .from('skill_offers')
      .select('mentor_id')
      .eq('id', offerId)
      .single();
    if (offerRow) mentorId = pickString(offerRow as RowRecord, ['mentor_id']);
  }

  const payload: RowRecord = {};
  payload[bookingCol] = input.bookingId;
  payload[offerCol] = offerId;
  if (mentorCol && mentorId) payload[mentorCol] = mentorId;
  payload[learnerCol] = input.learnerId;
  payload[scoreCol] = input.score;
  payload[commentCol] = input.comment.trim();

  const { data: inserted, error: insertErr } = await admin
    .from('ratings')
    .insert(payload)
    .select()
    .single();

  if (insertErr || !inserted) {
    throw new Error('RATING_INSERT_FAILED');
  }

  // Update cached average_rating on skill_offers if offerId is present
  if (offerId) {
    const { data: offerRatings } = await admin
      .from('ratings')
      .select('*')
      .eq(offerCol, offerId);
    if (Array.isArray(offerRatings) && offerRatings.length > 0) {
      const scores = offerRatings
        .map((r) => pickNumber(r as RowRecord, ['rating', 'score', 'stars'], 0))
        .filter((s) => s > 0);
      if (scores.length > 0) {
        const avg = Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1));
        await admin.from('skill_offers').update({ average_rating: avg }).eq('id', offerId);
      }
    }
  }

  return inserted;
}
