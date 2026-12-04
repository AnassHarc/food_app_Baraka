import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma.service.js';
import { CreateReservationDto } from './dto/reservations.dto.js';

interface ReservationViewer {
  id: string;
  role: UserRole;
  customer: { id: string } | null;
  business: { id: string } | null;
  staff?: { businessId: string } | null;
}

const RESERVATION_INCLUDE = {
  offer: {
    include: {
      business: true,
    },
  },
  order: true,
} as const;

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(customerId: string, data: CreateReservationDto) {
    return this.prisma.$transaction(async (tx) => {
      const offer = await tx.offer.findUnique({
        where: { id: data.offerId },
        include: { business: { select: { id: true, status: true } } },
      });

      if (!offer) {
        throw new NotFoundException('Offre introuvable');
      }

      if (!offer.isActive) {
        throw new BadRequestException("Cette offre n'est plus disponible");
      }

      // A business can only sell while approved; admin suspension blocks new reservations.
      if (offer.business.status !== 'APPROVED') {
        throw new BadRequestException(
          "Ce commerce n'est pas disponible pour le moment",
        );
      }

      if (offer.pickupEnd.getTime() < Date.now()) {
        throw new BadRequestException(
          'La période de collecte de cette offre est terminée',
        );
      }

      if (offer.quantity < data.quantity) {
        throw new BadRequestException(
          'Il ne reste pas assez de paniers disponibles',
        );
      }

      // Conditional decrement: the WHERE clause guarantees stock cannot go
      // negative even if two customers reserve the last basket concurrently.
      const { count } = await tx.offer.updateMany({
        where: {
          id: data.offerId,
          isActive: true,
          quantity: { gte: data.quantity },
        },
        data: { quantity: { decrement: data.quantity } },
      });

      if (count === 0) {
        throw new BadRequestException(
          'Les paniers ont été pris par un autre client, veuillez réessayer',
        );
      }

      const qrCode = `BARAKA-${randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`;
      const totalPrice = Number((offer.discountedPrice * data.quantity).toFixed(2));

      const reservation = await tx.reservation.create({
        data: {
          customerId,
          offerId: data.offerId,
          quantity: data.quantity,
          totalPrice,
          qrCode,
          status: 'PENDING',
        },
        include: RESERVATION_INCLUDE,
      });

      await tx.order.create({
        data: {
          reservationId: reservation.id,
          paymentMethod: data.paymentMethod,
          paymentStatus: 'PENDING',
        },
      });

      return reservation;
    });
  }

  async findByCustomer(customerId: string) {
    return this.prisma.reservation.findMany({
      where: { customerId },
      include: RESERVATION_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, viewer: ReservationViewer) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
      include: RESERVATION_INCLUDE,
    });

    if (!reservation) {
      throw new NotFoundException('Réservation introuvable');
    }

    const isOwner = reservation.customerId === viewer.customer?.id;
    const isBusinessOwner =
      reservation.offer.businessId === viewer.business?.id;
    const isStaff =
      reservation.offer.businessId === viewer.staff?.businessId;
    const isAdmin = viewer.role === 'ADMIN';

    if (!isOwner && !isBusinessOwner && !isStaff && !isAdmin) {
      throw new ForbiddenException(
        "Vous n'avez pas accès à cette réservation",
      );
    }

    return reservation;
  }

  async validateQr(businessId: string, qrCode: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { qrCode },
      include: {
        offer: true,
        order: true,
        customer: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    if (!reservation) {
      throw new NotFoundException('Code QR invalide');
    }

    if (reservation.offer.businessId !== businessId) {
      throw new BadRequestException(
        'Ce code QR appartient à un autre établissement',
      );
    }

    if (reservation.status === 'COLLECTED') {
      throw new BadRequestException('Cette commande a déjà été récupérée');
    }

    if (reservation.status === 'CANCELLED' || reservation.status === 'REFUNDED') {
      throw new BadRequestException(
        "Cette réservation n'est plus valide",
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // Conditional update prevents two scanners from collecting the same
      // reservation at the same time.
      const { count } = await tx.reservation.updateMany({
        where: { id: reservation.id, status: { not: 'COLLECTED' } },
        data: { status: 'COLLECTED' },
      });

      if (count === 0) {
        throw new BadRequestException('Cette commande a déjà été récupérée');
      }

      await tx.order.update({
        where: { reservationId: reservation.id },
        data: {
          collectedAt: new Date(),
          paymentStatus: 'PAID',
        },
      });

      return tx.reservation.findUniqueOrThrow({
        where: { id: reservation.id },
        include: RESERVATION_INCLUDE,
      });
    });
  }
}
