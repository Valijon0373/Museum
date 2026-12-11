import { Router } from 'express';
import { z } from 'zod';
import { query, withDbContext } from '../../db/pool.js';
import { optionalAuth, requireAuth, requireRoles } from '../../middleware/auth.js';
import { publicSubmitLimiter } from '../../middleware/rateLimit.js';
import { validateBody } from '../../middleware/validate.js';
import { logActivity } from '../../utils/audit.js';
import { generateCode, slugify } from '../../utils/codes.js';
import { badRequest, conflict, notFound } from '../../utils/errors.js';
import { dispatchNotification } from '../../utils/notifications.js';

export const tourismRouter = Router();

const canManageTourism = (roles?: string[]) =>
  !!roles?.some((r) => ['super_admin', 'tourism_manager', 'content_editor'].includes(r));

// --- SCHEMAS ---
const packageSchema = z.object({
  slug: z.string().min(2).max(180).optional(),
  title_uz: z.string().min(2).max(300),
  title_ru: z.string().max(300).default(''),
  title_en: z.string().max(300).default(''),
  short_description_uz: z.string().default(''),
  short_description_ru: z.string().default(''),
  short_description_en: z.string().default(''),
  description_uz: z.string().default(''),
  description_ru: z.string().default(''),
  description_en: z.string().default(''),
  destination: z.string().max(200).default(''),
  package_type: z.string().max(80).default('cultural'),
  duration_days: z.coerce.number().int().min(1).max(60),
  price: z.coerce.number().min(0),
  currency: z.enum(['UZS', 'USD', 'EUR']).default('UZS'),
  max_people: z.coerce.number().int().min(1).max(500),
  included_services_uz: z.array(z.string()).default([]),
  included_services_ru: z.array(z.string()).default([]),
  included_services_en: z.array(z.string()).default([]),
  excluded_services_uz: z.array(z.string()).default([]),
  excluded_services_ru: z.array(z.string()).default([]),
  excluded_services_en: z.array(z.string()).default([]),
  requirements_uz: z.string().default(''),
  requirements_ru: z.string().default(''),
  requirements_en: z.string().default(''),
  cover_image: z.string().optional().nullable(),
  gallery_urls: z.array(z.string()).default([]),
  is_featured: z.boolean().default(false),
  is_demo: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  itineraries: z
    .array(
      z.object({
        day_number: z.coerce.number().int().min(1),
        title_uz: z.string().min(1),
        title_ru: z.string().default(''),
        title_en: z.string().default(''),
        description_uz: z.string().default(''),
        description_ru: z.string().default(''),
        description_en: z.string().default(''),
        location: z.string().default(''),
        sort_order: z.coerce.number().int().default(0),
      })
    )
    .optional(),
});

const availabilitySchema = z.object({
  available_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format must be YYYY-MM-DD'),
  capacity: z.coerce.number().int().min(1).max(500),
  status: z.enum(['open', 'full', 'closed']).default('open'),
});

const createBookingSchema = z.object({
  package_id: z.string().uuid(),
  customer_name: z.string().min(2).max(220),
  customer_phone: z.string().min(7).max(60),
  customer_email: z.string().email().optional().or(z.literal('')),
  travel_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format must be YYYY-MM-DD'),
  people_count: z.coerce.number().int().min(1).max(100),
  customer_note: z.string().max(1500).optional().default(''),
  consent_accepted: z.literal(true),
});

const bookingLookupSchema = z.object({
  booking_code: z.string().min(6).max(40),
  verification: z.string().min(4).max(255), // Must match phone digits or email
});

const updateBookingStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'cancelled', 'completed']),
  note: z.string().max(1000).optional().default(''),
  admin_note: z.string().max(1500).optional(),
});

function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

// ============================================================================
// TOUR PACKAGES
// ============================================================================
tourismRouter.get('/packages', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = req.query.all === 'true' && canManageTourism(req.user?.roles);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const destination = typeof req.query.destination === 'string' ? req.query.destination.trim() : '';
    const packageType = typeof req.query.type === 'string' ? req.query.type.trim() : '';
    const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : undefined;
    const duration = req.query.duration ? Number(req.query.duration) : undefined;
    const featured = req.query.featured === 'true';

    const conds: string[] = [];
    const params: unknown[] = [];

    if (!includeAll) conds.push(`status = 'published'`);
    if (featured) conds.push(`is_featured = TRUE`);
    if (destination && destination !== 'all') {
      params.push(`%${destination}%`);
      conds.push(`destination ILIKE $${params.length}`);
    }
    if (packageType && packageType !== 'all') {
      params.push(packageType);
      conds.push(`package_type = $${params.length}`);
    }
    if (minPrice !== undefined && Number.isFinite(minPrice)) {
      params.push(minPrice);
      conds.push(`price >= $${params.length}`);
    }
    if (maxPrice !== undefined && Number.isFinite(maxPrice)) {
      params.push(maxPrice);
      conds.push(`price <= $${params.length}`);
    }
    if (duration && Number.isFinite(duration)) {
      params.push(duration);
      conds.push(`duration_days = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conds.push(
        `(title_uz ILIKE ${p} OR title_ru ILIKE ${p} OR title_en ILIKE ${p} OR destination ILIKE ${p})`
      );
    }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const result = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      (client) =>
        client.query(
          `SELECT * FROM tour_packages ${where} ORDER BY is_featured DESC, created_at DESC`,
          params
        )
    );
    res.json({ items: result.rows });
  } catch (err) {
    next(err);
  }
});

tourismRouter.get('/packages/:slug', optionalAuth, async (req, res, next) => {
  try {
    const includeAll = canManageTourism(req.user?.roles);
    const data = await withDbContext(
      { userId: req.user?.id, roles: req.user?.roles },
      async (client) => {
        const pkgRes = await client.query(
          `SELECT * FROM tour_packages WHERE slug = $1 ${includeAll ? '' : "AND status = 'published'"}`,
          [req.params.slug]
        );
        const pkg = pkgRes.rows[0];
        if (!pkg) return null;

        const itinRes = await client.query(
          'SELECT * FROM tour_itineraries WHERE package_id = $1 ORDER BY sort_order ASC, day_number ASC',
          [pkg.id]
        );
        const availRes = await client.query(
          `SELECT id, available_date, capacity, reserved_count, (capacity - reserved_count) AS remaining_seats, status
           FROM tour_availability
           WHERE package_id = $1 AND available_date >= CURRENT_DATE
           ORDER BY available_date ASC
           LIMIT 60`,
          [pkg.id]
        );
        return { pkg, itineraries: itinRes.rows, availability: availRes.rows };
      }
    );

    if (!data) return next(notFound('Tour package not found'));
    res.json({
      item: data.pkg,
      itineraries: data.itineraries,
      availability: data.availability,
    });
  } catch (err) {
    next(err);
  }
});

tourismRouter.post(
  '/packages',
  requireAuth,
  requireRoles('super_admin', 'tourism_manager'),
  validateBody(packageSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof packageSchema>;
      const slug = d.slug ? slugify(d.slug) : slugify(d.title_uz);

      const created = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const ins = await client.query(
            `INSERT INTO tour_packages (
              slug, title_uz, title_ru, title_en,
              short_description_uz, short_description_ru, short_description_en,
              description_uz, description_ru, description_en,
              destination, package_type, duration_days, price, currency, max_people,
              included_services_uz, included_services_ru, included_services_en,
              excluded_services_uz, excluded_services_ru, excluded_services_en,
              requirements_uz, requirements_ru, requirements_en,
              cover_image, gallery_urls, is_featured, is_demo, status
            ) VALUES (
              $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,
              $17::jsonb,$18::jsonb,$19::jsonb,$20::jsonb,$21::jsonb,$22::jsonb,
              $23,$24,$25,$26,$27::jsonb,$28,$29,$30
            ) RETURNING *`,
            [
              slug,
              d.title_uz,
              d.title_ru,
              d.title_en,
              d.short_description_uz,
              d.short_description_ru,
              d.short_description_en,
              d.description_uz,
              d.description_ru,
              d.description_en,
              d.destination,
              d.package_type,
              d.duration_days,
              d.price,
              d.currency,
              d.max_people,
              JSON.stringify(d.included_services_uz),
              JSON.stringify(d.included_services_ru),
              JSON.stringify(d.included_services_en),
              JSON.stringify(d.excluded_services_uz),
              JSON.stringify(d.excluded_services_ru),
              JSON.stringify(d.excluded_services_en),
              d.requirements_uz,
              d.requirements_ru,
              d.requirements_en,
              d.cover_image ?? null,
              JSON.stringify(d.gallery_urls),
              d.is_featured,
              d.is_demo,
              d.status,
            ]
          );
          const pkg = ins.rows[0];
          if (d.itineraries?.length) {
            for (const it of d.itineraries) {
              await client.query(
                `INSERT INTO tour_itineraries (
                  package_id, day_number, title_uz, title_ru, title_en,
                  description_uz, description_ru, description_en, location, sort_order
                ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
                [
                  pkg.id,
                  it.day_number,
                  it.title_uz,
                  it.title_ru,
                  it.title_en,
                  it.description_uz,
                  it.description_ru,
                  it.description_en,
                  it.location,
                  it.sort_order,
                ]
              );
            }
          }
          await logActivity(
            {
              userId: req.user!.id,
              action: 'CREATE_TOUR_PACKAGE',
              entityType: 'tour_package',
              entityId: pkg.id,
              details: { slug },
              ipAddress: req.ip,
            },
            client
          );
          return pkg;
        }
      );

      res.status(201).json({ item: created });
    } catch (err) {
      next(err);
    }
  }
);

tourismRouter.put(
  '/packages/:id',
  requireAuth,
  requireRoles('super_admin', 'tourism_manager'),
  validateBody(packageSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof packageSchema>;
      const updated = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const upd = await client.query(
            `UPDATE tour_packages SET
              slug=COALESCE($1, slug),
              title_uz=$2, title_ru=$3, title_en=$4,
              short_description_uz=$5, short_description_ru=$6, short_description_en=$7,
              description_uz=$8, description_ru=$9, description_en=$10,
              destination=$11, package_type=$12, duration_days=$13, price=$14, currency=$15, max_people=$16,
              included_services_uz=$17::jsonb, included_services_ru=$18::jsonb, included_services_en=$19::jsonb,
              excluded_services_uz=$20::jsonb, excluded_services_ru=$21::jsonb, excluded_services_en=$22::jsonb,
              requirements_uz=$23, requirements_ru=$24, requirements_en=$25,
              cover_image=$26, gallery_urls=$27::jsonb, is_featured=$28, is_demo=$29, status=$30
             WHERE id = $31 RETURNING *`,
            [
              d.slug ? slugify(d.slug) : null,
              d.title_uz,
              d.title_ru,
              d.title_en,
              d.short_description_uz,
              d.short_description_ru,
              d.short_description_en,
              d.description_uz,
              d.description_ru,
              d.description_en,
              d.destination,
              d.package_type,
              d.duration_days,
              d.price,
              d.currency,
              d.max_people,
              JSON.stringify(d.included_services_uz),
              JSON.stringify(d.included_services_ru),
              JSON.stringify(d.included_services_en),
              JSON.stringify(d.excluded_services_uz),
              JSON.stringify(d.excluded_services_ru),
              JSON.stringify(d.excluded_services_en),
              d.requirements_uz,
              d.requirements_ru,
              d.requirements_en,
              d.cover_image ?? null,
              JSON.stringify(d.gallery_urls),
              d.is_featured,
              d.is_demo,
              d.status,
              req.params.id,
            ]
          );
          if (!upd.rows[0]) return null;
          if (d.itineraries) {
            await client.query('DELETE FROM tour_itineraries WHERE package_id = $1', [req.params.id]);
            for (const it of d.itineraries) {
              await client.query(
                `INSERT INTO tour_itineraries (
                  package_id, day_number, title_uz, title_ru, title_en,
                  description_uz, description_ru, description_en, location, sort_order
                ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
                [
                  req.params.id,
                  it.day_number,
                  it.title_uz,
                  it.title_ru,
                  it.title_en,
                  it.description_uz,
                  it.description_ru,
                  it.description_en,
                  it.location,
                  it.sort_order,
                ]
              );
            }
          }
          await logActivity(
            {
              userId: req.user!.id,
              action: 'UPDATE_TOUR_PACKAGE',
              entityType: 'tour_package',
              entityId: req.params.id,
              ipAddress: req.ip,
            },
            client
          );
          return upd.rows[0];
        }
      );

      if (!updated) return next(notFound('Tour package not found'));
      res.json({ item: updated });
    } catch (err) {
      next(err);
    }
  }
);

tourismRouter.delete(
  '/packages/:id',
  requireAuth,
  requireRoles('super_admin', 'tourism_manager'),
  async (req, res, next) => {
    try {
      const del = await query('DELETE FROM tour_packages WHERE id = $1 RETURNING id', [
        req.params.id,
      ]);
      if (!del.rows[0]) return next(notFound('Tour package not found'));
      await logActivity({
        userId: req.user!.id,
        action: 'DELETE_TOUR_PACKAGE',
        entityType: 'tour_package',
        entityId: req.params.id,
        ipAddress: req.ip,
      });
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// AVAILABILITY CHECK & MANAGEMENT
// ============================================================================
tourismRouter.get('/availability', async (req, res, next) => {
  try {
    const packageId = typeof req.query.packageId === 'string' ? req.query.packageId : '';
    const date = typeof req.query.date === 'string' ? req.query.date : '';
    const peopleCount = Math.max(1, Number(req.query.peopleCount || 1));

    if (!packageId || !date) {
      return next(badRequest('packageId and date are required'));
    }

    const pkgRes = await query<{
      id: string;
      price: string;
      currency: string;
      max_people: number;
      status: string;
    }>('SELECT id, price, currency, max_people, status FROM tour_packages WHERE id = $1', [
      packageId,
    ]);
    const pkg = pkgRes.rows[0];
    if (!pkg || pkg.status !== 'published') {
      return next(notFound('Tour package not found'));
    }

    const availRes = await query<{
      capacity: number;
      reserved_count: number;
      status: string;
    }>(
      'SELECT capacity, reserved_count, status FROM tour_availability WHERE package_id = $1 AND available_date = $2',
      [packageId, date]
    );

    const slot = availRes.rows[0];
    const capacity = slot ? slot.capacity : pkg.max_people;
    const reserved = slot ? slot.reserved_count : 0;
    const remaining = Math.max(0, capacity - reserved);
    const isOpen = !slot || slot.status === 'open';
    const available = isOpen && remaining >= peopleCount;
    const unitPrice = Number(pkg.price);

    res.json({
      available,
      capacity,
      reserved,
      remaining,
      status: slot ? slot.status : 'open',
      unitPrice,
      totalPrice: unitPrice * peopleCount,
      currency: pkg.currency,
    });
  } catch (err) {
    next(err);
  }
});

tourismRouter.put(
  '/packages/:id/availability',
  requireAuth,
  requireRoles('super_admin', 'tourism_manager'),
  validateBody(availabilitySchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof availabilitySchema>;
      const upserted = await query(
        `INSERT INTO tour_availability (package_id, available_date, capacity, status)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (package_id, available_date)
         DO UPDATE SET capacity = EXCLUDED.capacity, status = EXCLUDED.status
         RETURNING *`,
        [req.params.id, d.available_date, d.capacity, d.status]
      );
      res.json({ item: upserted.rows[0] });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// TRANSACTIONAL BOOKING CREATION (Server-side pricing + row lock for concurrency)
// ============================================================================
tourismRouter.post(
  '/bookings',
  publicSubmitLimiter,
  validateBody(createBookingSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof createBookingSchema>;

      const today = new Date().toISOString().slice(0, 10);
      if (d.travel_date < today) {
        return next(badRequest('Travel date cannot be in the past'));
      }

      const booking = await withDbContext({}, async (client) => {
        // 1. Lock package row to read authoritative server-side price & max_people
        const pkgRes = await client.query<{
          id: string;
          title_uz: string;
          price: string;
          currency: string;
          max_people: number;
          status: string;
        }>(
          `SELECT id, title_uz, price, currency, max_people, status
           FROM tour_packages WHERE id = $1 AND status = 'published'`,
          [d.package_id]
        );
        const pkg = pkgRes.rows[0];
        if (!pkg) throw notFound('Selected tour package is not available');

        // 2. Ensure availability row exists, then lock it WITH FOR UPDATE to prevent race conditions
        await client.query(
          `INSERT INTO tour_availability (package_id, available_date, capacity, reserved_count, status)
           VALUES ($1, $2, $3, 0, 'open')
           ON CONFLICT (package_id, available_date) DO NOTHING`,
          [pkg.id, d.travel_date, pkg.max_people]
        );

        const slotRes = await client.query<{
          id: string;
          capacity: number;
          reserved_count: number;
          status: string;
        }>(
          `SELECT id, capacity, reserved_count, status
           FROM tour_availability
           WHERE package_id = $1 AND available_date = $2
           FOR UPDATE`,
          [pkg.id, d.travel_date]
        );
        const slot = slotRes.rows[0];

        if (slot.status !== 'open') {
          throw conflict('Selected date is closed or fully booked');
        }
        const remaining = slot.capacity - slot.reserved_count;
        if (d.people_count > remaining) {
          throw conflict(`Only ${remaining} seat(s) remaining for ${d.travel_date}`);
        }

        // 3. Reserve seats atomically
        const newReserved = slot.reserved_count + d.people_count;
        const newSlotStatus = newReserved >= slot.capacity ? 'full' : 'open';
        await client.query(
          `UPDATE tour_availability SET reserved_count = $1, status = $2 WHERE id = $3`,
          [newReserved, newSlotStatus, slot.id]
        );

        // 4. Authoritative server-side price calculation (never trusts frontend price)
        const unitPrice = Number(pkg.price);
        const totalPrice = Number((unitPrice * d.people_count).toFixed(2));
        const bookingCode = generateCode('LAZ');

        const ins = await client.query(
          `INSERT INTO tour_bookings (
            booking_code, package_id, customer_name, customer_phone, customer_email,
            travel_date, people_count, unit_price, total_price, currency,
            status, customer_note, consent_accepted
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending',$11,TRUE)
          RETURNING id, booking_code, package_id, travel_date, people_count, unit_price, total_price, currency, status, created_at`,
          [
            bookingCode,
            pkg.id,
            d.customer_name.trim(),
            d.customer_phone.trim(),
            d.customer_email ? d.customer_email.trim().toLowerCase() : null,
            d.travel_date,
            d.people_count,
            unitPrice,
            totalPrice,
            pkg.currency,
            d.customer_note,
          ]
        );

        await client.query(
          `INSERT INTO booking_status_history (booking_id, old_status, new_status, note)
           VALUES ($1, NULL, 'pending', 'Booking created via public portal')`,
          [ins.rows[0].id]
        );

        return { booking: ins.rows[0], packageTitle: pkg.title_uz };
      });

      // Non-blocking notifications
      await dispatchNotification({
        type: 'booking_created_admin',
        subject: `New Tour Booking: ${booking.booking.booking_code}`,
        message: `Package: ${booking.packageTitle}\nDate: ${d.travel_date}\nGuests: ${d.people_count}`,
      });
      if (d.customer_email) {
        await dispatchNotification({
          type: 'booking_created_customer',
          recipientEmail: d.customer_email,
          subject: `Booking Received: ${booking.booking.booking_code}`,
          message: `Your booking for ${booking.packageTitle} on ${d.travel_date} is pending confirmation.`,
        });
      }

      res.status(201).json({
        booking: booking.booking,
        packageTitle: booking.packageTitle,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// SECURE BOOKING STATUS LOOKUP (Requires code + phone or email verification)
// Never leaks PII if only booking_code is guessed!
// ============================================================================
tourismRouter.post(
  '/bookings/status',
  publicSubmitLimiter,
  validateBody(bookingLookupSchema),
  async (req, res, next) => {
    try {
      const { booking_code, verification } = req.body as z.infer<typeof bookingLookupSchema>;

      const resBooking = await query<{
        booking_code: string;
        customer_phone: string;
        customer_email: string | null;
        travel_date: string;
        people_count: number;
        total_price: string;
        currency: string;
        status: string;
        created_at: string;
        package_title_uz: string;
        package_title_ru: string;
        package_title_en: string;
      }>(
        `SELECT b.booking_code, b.customer_phone, b.customer_email, b.travel_date,
                b.people_count, b.total_price, b.currency, b.status, b.created_at,
                p.title_uz AS package_title_uz, p.title_ru AS package_title_ru, p.title_en AS package_title_en
         FROM tour_bookings b
         JOIN tour_packages p ON p.id = b.package_id
         WHERE UPPER(b.booking_code) = UPPER($1)`,
        [booking_code.trim()]
      );

      const b = resBooking.rows[0];
      if (!b) {
        return next(notFound('Booking not found or verification details do not match'));
      }

      const cleanVerif = verification.trim().toLowerCase();
      const emailMatch = b.customer_email && b.customer_email.toLowerCase() === cleanVerif;
      const phoneMatch =
        normalizePhone(verification).length >= 7 &&
        normalizePhone(b.customer_phone).endsWith(normalizePhone(verification).slice(-7));

      if (!emailMatch && !phoneMatch) {
        return next(notFound('Booking not found or verification details do not match'));
      }

      // Return minimal non-PII status payload
      res.json({
        booking: {
          bookingCode: b.booking_code,
          status: b.status,
          travelDate: b.travel_date,
          peopleCount: b.people_count,
          totalPrice: Number(b.total_price),
          currency: b.currency,
          createdAt: b.created_at,
          packageTitle: {
            uz: b.package_title_uz,
            ru: b.package_title_ru,
            en: b.package_title_en,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// ADMIN BOOKINGS MANAGEMENT (Tourism Manager & Super Admin ONLY)
// ============================================================================
tourismRouter.get(
  '/bookings',
  requireAuth,
  requireRoles('super_admin', 'tourism_manager'),
  async (req, res, next) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : '';
      const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

      const conds: string[] = [];
      const params: unknown[] = [];

      if (status && status !== 'all') {
        params.push(status);
        conds.push(`b.status = $${params.length}`);
      }
      if (search) {
        params.push(`%${search}%`);
        const p = `$${params.length}`;
        conds.push(
          `(b.booking_code ILIKE ${p} OR b.customer_name ILIKE ${p} OR b.customer_phone ILIKE ${p})`
        );
      }

      const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
      const result = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        (client) =>
          client.query(
            `SELECT b.*, p.title_uz AS package_title_uz, p.title_ru AS package_title_ru, p.title_en AS package_title_en,
                    COALESCE(
                      (SELECT json_agg(
                        json_build_object(
                          'id', h.id, 'old_status', h.old_status, 'new_status', h.new_status,
                          'note', h.note, 'created_at', h.created_at, 'changed_by_name', pr.full_name
                        ) ORDER BY h.created_at DESC
                      ) FROM booking_status_history h LEFT JOIN profiles pr ON pr.id = h.changed_by
                        WHERE h.booking_id = b.id),
                      '[]'::json
                    ) AS history
             FROM tour_bookings b
             JOIN tour_packages p ON p.id = b.package_id
             ${where}
             ORDER BY b.created_at DESC`,
            params
          )
      );
      res.json({ items: result.rows });
    } catch (err) {
      next(err);
    }
  }
);

tourismRouter.patch(
  '/bookings/:id/status',
  requireAuth,
  requireRoles('super_admin', 'tourism_manager'),
  validateBody(updateBookingStatusSchema),
  async (req, res, next) => {
    try {
      const d = req.body as z.infer<typeof updateBookingStatusSchema>;
      const updated = await withDbContext(
        { userId: req.user!.id, roles: req.user!.roles },
        async (client) => {
          const curRes = await client.query<{
            id: string;
            booking_code: string;
            package_id: string;
            travel_date: string;
            people_count: number;
            status: string;
            customer_email: string | null;
          }>('SELECT * FROM tour_bookings WHERE id = $1 FOR UPDATE', [req.params.id]);
          const cur = curRes.rows[0];
          if (!cur) return null;

          const oldStatus = cur.status;

          // Release seats if transitioning into 'cancelled' from an active status
          if (oldStatus !== 'cancelled' && d.status === 'cancelled') {
            await client.query(
              `UPDATE tour_availability
               SET reserved_count = GREATEST(0, reserved_count - $1),
                   status = CASE WHEN status = 'full' THEN 'open' ELSE status END
               WHERE package_id = $2 AND available_date = $3`,
              [cur.people_count, cur.package_id, cur.travel_date]
            );
          }

          // Re-reserve seats if reopening a cancelled booking
          if (oldStatus === 'cancelled' && d.status !== 'cancelled') {
            const slotRes = await client.query<{ id: string; capacity: number; reserved_count: number }>(
              `SELECT id, capacity, reserved_count FROM tour_availability
               WHERE package_id = $1 AND available_date = $2 FOR UPDATE`,
              [cur.package_id, cur.travel_date]
            );
            if (slotRes.rows[0]) {
              const slot = slotRes.rows[0];
              if (slot.reserved_count + cur.people_count > slot.capacity) {
                throw conflict('Not enough remaining capacity to reactivate this booking');
              }
              await client.query(
                `UPDATE tour_availability
                 SET reserved_count = reserved_count + $1,
                     status = CASE WHEN reserved_count + $1 >= capacity THEN 'full' ELSE 'open' END
                 WHERE id = $2`,
                [cur.people_count, slot.id]
              );
            }
          }

          const upd = await client.query(
            `UPDATE tour_bookings SET status = $1, admin_note = COALESCE($2, admin_note)
             WHERE id = $3 RETURNING *`,
            [d.status, d.admin_note ?? null, cur.id]
          );

          await client.query(
            `INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by, note)
             VALUES ($1,$2,$3,$4,$5)`,
            [cur.id, oldStatus, d.status, req.user!.id, d.note]
          );

          await logActivity(
            {
              userId: req.user!.id,
              action: 'UPDATE_BOOKING_STATUS',
              entityType: 'tour_booking',
              entityId: cur.id,
              details: { bookingCode: cur.booking_code, oldStatus, newStatus: d.status },
              ipAddress: req.ip,
            },
            client
          );

          return { row: upd.rows[0], customerEmail: cur.customer_email, bookingCode: cur.booking_code };
        }
      );

      if (!updated) return next(notFound('Booking not found'));

      if (updated.customerEmail) {
        await dispatchNotification({
          type: 'booking_status_changed',
          recipientEmail: updated.customerEmail,
          subject: `Booking ${updated.bookingCode} Status Updated: ${d.status}`,
          message: `Your booking status is now '${d.status}'. ${d.note || ''}`,
        });
      }

      res.json({ item: updated.row });
    } catch (err) {
      next(err);
    }
  }
);
