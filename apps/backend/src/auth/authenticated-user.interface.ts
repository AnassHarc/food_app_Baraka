import type { BusinessStatus, UserRole } from '@prisma/client';

/**
 * Shape of the object attached to `request.user` by JwtStrategy.
 * It mirrors the safe select used by AuthService (never includes the password).
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  isVerified: boolean;
  customer: { id: string } | null;
  business: {
    id: string;
    name: string;
    status: BusinessStatus;
    isApproved: boolean;
  } | null;
  staff: { id: string; businessId: string } | null;
}
