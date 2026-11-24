import { z } from 'zod';

const trimmed = (max) => z.string().trim().max(max);
const email = z.string().trim().toLowerCase().max(254).email('Please enter a valid email address');
const optionalEmail = z.union([email, z.literal('')]).optional().default('');
const phone = z.string().trim().max(40).regex(/^[0-9+().\-\s]*$/, 'Please enter a valid phone number').optional().default('');
const bool = z.union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')]);
// Spam-protection fields are validated by the honeypot middleware, which runs first and removes them.
const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');

export const idParam = z.object({ id: objectId });
export const slugParam = z.object({ slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,100}$/, 'Invalid slug') });

export const prayerSchema = z
  .object({
    isAnonymous: bool.optional().default(false),
    name: trimmed(120).optional().default(''),
    email: optionalEmail,
    phone,
    message: z.string().trim().min(5, 'Please share a little more about your request').max(5000),
  })
  .superRefine((v, ctx) => {
    if (!v.isAnonymous && !v.name) ctx.addIssue({ code: 'custom', path: ['name'], message: 'Please enter your name, or choose to submit anonymously' });
  })
  .transform((v) => (v.isAnonymous ? { ...v, name: '', phone: '' } : v));

export const contactSchema = z.object({
  name: trimmed(120).min(2, 'Please enter your name'),
  email,
  phone,
  subject: trimmed(200).min(2, 'Please add a subject'),
  reason: z.enum(['general', 'visit', 'membership', 'ministry', 'prayer', 'other']).optional().default('general'),
  message: z.string().trim().min(5, 'Please enter a message').max(5000),
  source: trimmed(60).regex(/^[a-z0-9-]*$/).optional().default('contact'),
});

export const registrationSchema = z.object({
  name: trimmed(120).min(2, 'Please enter your name'),
  email,
  phone,
  guests: z.coerce.number().int().min(0).max(20).optional().default(0),
  notes: trimmed(1000).optional().default(''),
});

export const checkoutSchema = z.object({
  /** Client idempotency key (UUID) — the same key never creates a second checkout. */
  requestId: z.string().uuid('Invalid request id').optional(),
  amountCents: z.coerce.number().int('Amount must be in whole cents'),
  frequency: z.enum(['one-time', 'monthly']),
  fund: z.string().trim().max(60).optional().default('general'),
  donor: z.object({
    name: trimmed(120).optional().default(''),
    email,
    message: trimmed(1000).optional().default(''),
    isAnonymous: bool.optional().default(false),
  }),
});

export const cancelSchema = { params: z.object({ id: z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id') }), body: z.object({ token: z.string().min(10).max(64) }) };

export const sessionParam = z.object({ sessionId: z.string().regex(/^cs_(test|live)_[A-Za-z0-9]{10,200}$/, 'Invalid session id') });

const password = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128)
  .regex(/[a-z]/, 'Password needs a lowercase letter')
  .regex(/[A-Z]/, 'Password needs an uppercase letter')
  .regex(/[0-9]/, 'Password needs a number');

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: password });

export const createUserSchema = z.object({
  name: trimmed(120).min(2),
  email,
  role: z.enum(['editor', 'admin', 'superadmin']),
  password,
});
export const updateUserSchema = z.object({
  name: trimmed(120).min(2).optional(),
  role: z.enum(['editor', 'admin', 'superadmin']).optional(),
  active: z.boolean().optional(),
  password: password.optional(),
});

export const prayerUpdateSchema = z.object({
  status: z.enum(['new', 'praying', 'followed-up', 'answered', 'archived']).optional(),
  adminNotes: trimmed(5000).optional(),
});
export const contactUpdateSchema = z.object({
  status: z.enum(['new', 'read', 'replied', 'archived']).optional(),
  adminNotes: trimmed(5000).optional(),
});
export const registrationUpdateSchema = z.object({ status: z.enum(['registered', 'cancelled', 'attended']) });

export const listQuery = z
  .object({
    q: z.string().max(100).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.string().max(40).regex(/^-?[A-Za-z.]+$/).optional(),
    from: z.string().max(40).optional(),
    to: z.string().max(40).optional(),
  })
  .passthrough();
