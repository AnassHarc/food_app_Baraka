import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma.service.js';
import { LoginDto, RegisterDto } from './dto/auth.dto.js';

const BCRYPT_ROUNDS = 12;

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  role: true,
  firstName: true,
  lastName: true,
  phone: true,
  isVerified: true,
  createdAt: true,
  customer: { select: { id: true } },
  business: { select: { id: true, name: true, status: true, isApproved: true } },
  staff: { select: { id: true, businessId: true } },
} satisfies Prisma.UserSelect;

type SafeUser = Prisma.UserGetPayload<{ select: typeof SAFE_USER_SELECT }>;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(data: RegisterDto) {
    const existingUser = await this.prisma.user.findFirst({
      where: { OR: [{ email: data.email }, { phone: data.phone }] },
      select: { email: true, phone: true },
    });

    if (existingUser) {
      const field =
        existingUser.email === data.email
          ? 'Un compte existe déjà avec cette adresse email'
          : 'Un compte existe déjà avec ce numéro de téléphone';
      throw new ConflictException(field);
    }

    const hashedPassword = await bcrypt.hash(data.password, BCRYPT_ROUNDS);

    try {
      const user = await this.prisma.user.create({
        data: {
          email: data.email,
          password: hashedPassword,
          role: data.role,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          customer: data.role === 'CUSTOMER' ? { create: {} } : undefined,
          business:
            data.role === 'BUSINESS'
              ? {
                  create: {
                    name: data.businessName ?? `${data.firstName} ${data.lastName}`,
                    address: data.address ?? 'Adresse à compléter',
                    city: {
                      connectOrCreate: {
                        where: { name: data.cityName ?? 'Casablanca' },
                        create: { name: data.cityName ?? 'Casablanca' },
                      },
                    },
                    status: 'PENDING',
                    isApproved: false,
                  },
                }
              : undefined,
        },
        select: SAFE_USER_SELECT,
      });

      return this.generateToken(user);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Un compte existe déjà avec ces informations',
        );
      }
      throw error;
    }
  }

  async login(data: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user || !(await bcrypt.compare(data.password, user.password))) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    const safeUser = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: SAFE_USER_SELECT,
    });

    return this.generateToken(safeUser);
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    return user;
  }

  async validateUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    return user;
  }

  private generateToken(user: SafeUser) {
    const payload = { sub: user.id, email: user.email, role: user.role };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        isVerified: user.isVerified,
        customerId: user.customer?.id ?? null,
        businessId: user.business?.id ?? null,
        business: user.business ?? null,
        staff: user.staff ?? null,
        staffId: user.staff?.id ?? null,
      },
    };
  }
}
