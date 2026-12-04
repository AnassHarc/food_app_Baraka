import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service.js';
import {
  AdminListQuery,
  BusinessStatusFilter,
  CreateCityDto,
  OffersFilter,
  OrdersFilter,
  UpdateBusinessStatusDto,
} from './dto/admin.dto.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats() {
    const [
      totalCustomers,
      totalBusinesses,
      pendingBusinesses,
      totalOffers,
      activeOffers,
      totalReservations,
      revenue,
      pendingPartners,
      recentReservations,
    ] = await Promise.all([
      this.prisma.user.count({ where: { role: 'CUSTOMER' } }),
      this.prisma.business.count(),
      this.prisma.business.count({ where: { status: 'PENDING' } }),
      this.prisma.offer.count(),
      this.prisma.offer.count({ where: { isActive: true, quantity: { gt: 0 } } }),
      this.prisma.reservation.count(),
      this.prisma.reservation.aggregate({
        where: { status: 'COLLECTED' },
        _sum: { totalPrice: true },
      }),
      this.prisma.business.findMany({
        where: { status: 'PENDING' },
        include: {
          city: true,
          user: { select: { email: true } },
        },
        orderBy: { id: 'desc' },
        take: 5,
      }),
      this.prisma.reservation.findMany({
        include: {
          customer: {
            include: {
              user: { select: { firstName: true, lastName: true } },
            },
          },
          offer: {
            select: {
              title: true,
              business: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);

    return {
      totalCustomers,
      totalBusinesses,
      pendingBusinesses,
      totalOffers,
      activeOffers,
      totalReservations,
      totalRevenue: Number((revenue._sum.totalPrice ?? 0).toFixed(2)),
      pendingPartners,
      recentReservations,
    };
  }

  async listBusinesses(query: BusinessStatusFilter) {
    return this.prisma.business.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
        ...(query.q
          ? {
              OR: [
                { name: { contains: query.q, mode: 'insensitive' } },
                { address: { contains: query.q, mode: 'insensitive' } },
                {
                  user: {
                    email: { contains: query.q, mode: 'insensitive' },
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        city: true,
        user: { select: { email: true, phone: true, isVerified: true } },
        _count: { select: { offers: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async updateBusinessStatus(
    id: string,
    data: UpdateBusinessStatusDto,
  ) {
    await this.requireBusiness(id);

    return this.prisma.business.update({
      where: { id },
      data: {
        status: data.status,
        isApproved: data.status === 'APPROVED',
      },
      include: {
        city: true,
        user: { select: { email: true } },
      },
    });
  }

  async listCustomers(query: AdminListQuery) {
    return this.prisma.user.findMany({
      where: {
        role: 'CUSTOMER',
        ...(query.q
          ? {
              OR: [
                { email: { contains: query.q, mode: 'insensitive' } },
                { firstName: { contains: query.q, mode: 'insensitive' } },
                { lastName: { contains: query.q, mode: 'insensitive' } },
                { phone: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        isVerified: true,
        createdAt: true,
        customer: {
          select: {
            _count: {
              select: {
                reservations: true,
                reviews: true,
                favorites: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listOrders(query: OrdersFilter) {
    return this.prisma.reservation.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
        ...(query.q
          ? {
              OR: [
                { qrCode: { contains: query.q, mode: 'insensitive' } },
                {
                  customer: {
                    user: {
                      email: { contains: query.q, mode: 'insensitive' },
                    },
                  },
                },
                {
                  offer: {
                    title: { contains: query.q, mode: 'insensitive' },
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        order: true,
        customer: {
          include: {
            user: { select: { firstName: true, lastName: true, email: true } },
          },
        },
        offer: {
          select: {
            title: true,
            business: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async listOffers(query: OffersFilter) {
    return this.prisma.offer.findMany({
      where: {
        ...(query.status === 'ACTIVE'
          ? { isActive: true }
          : query.status === 'INACTIVE'
            ? { isActive: false }
            : {}),
        ...(query.q
          ? {
              OR: [
                { title: { contains: query.q, mode: 'insensitive' } },
                {
                  business: {
                    name: { contains: query.q, mode: 'insensitive' },
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        business: { select: { id: true, name: true } },
        category: true,
        _count: { select: { reservations: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async moderateOffer(id: string, isActive: boolean) {
    const offer = await this.prisma.offer.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!offer) {
      throw new NotFoundException('Offre introuvable');
    }

    return this.prisma.offer.update({
      where: { id },
      data: { isActive },
      include: {
        business: { select: { id: true, name: true } },
        category: true,
      },
    });
  }

  async listCities() {
    return this.prisma.city.findMany({
      include: { _count: { select: { businesses: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async createCity(data: CreateCityDto) {
    try {
      return await this.prisma.city.create({ data: { name: data.name } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Cette ville existe déjà');
      }
      throw error;
    }
  }

  async getFinances() {
    const [payments, payouts, commissions, collected] = await Promise.all([
      this.prisma.payment.groupBy({
        by: ['status'],
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.payout.findMany({
        include: { business: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.commission.findMany({
        include: { business: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.reservation.aggregate({
        where: { status: 'COLLECTED' },
        _sum: { totalPrice: true },
      }),
    ]);

    const paymentTotals = Object.fromEntries(
      payments.map((group) => [
        group.status,
        {
          total: Number((group._sum.amount ?? 0).toFixed(2)),
          count: group._count._all,
        },
      ]),
    );

    return {
      collectedRevenue: Number((collected._sum.totalPrice ?? 0).toFixed(2)),
      paymentTotals,
      payouts,
      commissions,
    };
  }

  async listReviews() {
    return this.prisma.review.findMany({
      include: {
        customer: {
          include: {
            user: { select: { firstName: true, lastName: true, email: true } },
          },
        },
        business: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  private async requireBusiness(id: string) {
    const business = await this.prisma.business.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!business) {
      throw new NotFoundException('Établissement introuvable');
    }
  }
}
