import { z } from 'zod';

export const MOROCCAN_PHONE_REGEX = /^\+212[5-7]\d{8}$/;

/**
 * Registration is intentionally limited to CUSTOMER and BUSINESS.
 * ADMIN accounts must be created by an administrator (or the seed script),
 * never through the public API.
 */
export const registerSchema = z
  .object({
    email: z.email('Adresse email invalide').max(255),
    password: z
      .string()
      .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
      .max(72, 'Le mot de passe est trop long'),
    firstName: z.string().trim().min(1, 'Le prénom est requis').max(50),
    lastName: z.string().trim().min(1, 'Le nom est requis').max(50),
    phone: z
      .string()
      .regex(MOROCCAN_PHONE_REGEX, 'Numéro marocain invalide (format +2126XXXXXXXX)'),
    role: z.enum(['CUSTOMER', 'BUSINESS']).default('CUSTOMER'),
    businessName: z.string().trim().min(2).max(120).optional(),
    address: z.string().trim().min(3).max(255).optional(),
    cityName: z.string().trim().min(2).max(80).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'BUSINESS' && !data.businessName) {
      ctx.addIssue({
        code: 'custom',
        path: ['businessName'],
        message: "Le nom de l'établissement est requis",
      });
    }
  });

export const loginSchema = z.object({
  email: z.email('Adresse email invalide'),
  password: z.string().min(1, 'Le mot de passe est requis'),
});

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
