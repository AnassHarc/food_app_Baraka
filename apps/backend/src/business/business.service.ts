import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service.js';
import type { AddStaffDto, UpdateStaffDto } from './dto/business-staff.dto.js';

const STAFF_INCLUDE = {
  user: {
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      isVerified: true,
    },
  },
} satisfies Prisma.BusinessStaffInclude;

const BUSINESS_RESERVATION_INCLUDE = {
  offer: { select: { id: true, title: true, discountedPrice: true } },
  order: true,
  customer: {
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
    },
  },
} as const;

@Injectable()
export class BusinessService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(businessId: string) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const offers = await this.prisma.offer.findMany({
      where: { businessId },
      select: {
        id: true,
        isActive: true,
        quantity: true,
        reservations: {
          select: {
            status: true,
            totalPrice: true,
            createdAt: true,
          },
        },
      },
    });

    const reservations = offers.flatMap((offer) => offer.reservations);
    const collected = reservations.filter((r) => r.status === 'COLLECTED');
    const totalSales = collected.reduce((sum, r) => sum + r.totalPrice, 0);
    const todaySales = collected
      .filter((r) => r.createdAt >= startOfToday)
      .reduce((sum, r) => sum + r.totalPrice, 0);
    const totalOrders = reservations.length;
    const collectionRate =
      totalOrders > 0 ? (collected.length / totalOrders) * 100 : 0;

    return {
      totalSales: Number(totalSales.toFixed(2)),
      todaySales: Number(todaySales.toFixed(2)),
      totalOrders,
      collectedOrders: collected.length,
      pendingOrders: reservations.filter((r) => r.status === 'PENDING').length,
      collectionRate: Math.round(collectionRate),
      activeOffers: offers.filter((o) => o.isActive && o.quantity > 0).length,
      totalOffers: offers.length,
    };
  }

  async getMyOffers(businessId: string) {
    return this.prisma.offer.findMany({
      where: { businessId },
      include: {
        category: true,
        _count: { select: { reservations: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOffer(businessId: string, offerId: string) {
    const offer = await this.prisma.offer.findFirst({
      where: { id: offerId, businessId },
      include: { category: true },
    });

    if (!offer) {
      throw new NotFoundException('Offre introuvable');
    }

    return offer;
  }

  async getOrders(businessId: string) {
    return this.prisma.reservation.findMany({
      where: { offer: { businessId } },
      include: BUSINESS_RESERVATION_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getStaff(businessId: string) {
    return this.prisma.businessStaff.findMany({
      where: { businessId },
      include: STAFF_INCLUDE,
      orderBy: { id: 'asc' },
    });
  }

  async addStaff(businessId: string, data: AddStaffDto) {
    const business = await this.prisma.business.findUnique({
      where: { id: businessId },
      select: { id: true, userId: true },
    });

    if (!business) {
      throw new NotFoundException('Établissement introuvable');
    }

    const user = await this.prisma.user.findFirst({
      where: {
        ...(data.userId ? { id: data.userId } : {}),
        ...(data.email ? { email: data.email } : {}),
      },
      select: { id: true, role: true, staff: { select: { id: true } }, business: { select: { id: true } } },
    });

    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    if (user.role === 'ADMIN') {
      throw new ForbiddenException("Un administrateur ne peut pas être ajouté comme personnel");
    }

    if (user.id === business.userId || user.business) {
      throw new ConflictException("Cet utilisateur est déjà propriétaire d'un établissement");
    }

    if (user.staff) {
      throw new ConflictException('Cet utilisateur est déjà membre du personnel');
    }

    const userData = {
      ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
      ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
    };

    try {
      return await this.prisma.$transaction(async (tx) => {
        if (Object.keys(userData).length > 0) {
          await tx.user.update({ where: { id: user.id }, data: userData });
        }

        return tx.businessStaff.create({
          data: { businessId, userId: user.id },
          include: STAFF_INCLUDE,
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Cet utilisateur est déjà membre du personnel');
      }
      throw error;
    }
  }

  async updateStaff(businessId: string, staffId: string, data: UpdateStaffDto) {
    const staff = await this.assertStaff(businessId, staffId);

    const userData = {
      ...(data.email !== undefined ? { email: data.email } : {}),
      ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
      ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
    };

    if (Object.keys(userData).length === 0) {
      return staff;
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.user.update({ where: { id: staff.userId }, data: userData });
        return tx.businessStaff.findUniqueOrThrow({
          where: { id: staffId },
          include: STAFF_INCLUDE,
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Un compte existe déjà avec cet email');
      }
      throw error;
    }
  }

  async deleteStaff(businessId: string, staffId: string) {
    await this.assertStaff(businessId, staffId);

    await this.prisma.businessStaff.delete({ where: { id: staffId } });

    return { success: true };
  }

  private async assertStaff(businessId: string, staffId: string) {
    const staff = await this.prisma.businessStaff.findFirst({
      where: { id: staffId, businessId },
      include: STAFF_INCLUDE,
    });

    if (!staff) {
      throw new NotFoundException('Membre du personnel introuvable');
    }

    return staff;
  }
}
