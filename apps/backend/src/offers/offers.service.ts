import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service.js';
import {
  CreateOfferDto,
  ListOffersQuery,
  UpdateOfferDto,
} from './dto/offers.dto.js';

const OFFER_INCLUDE = {
  business: { include: { city: true } },
  category: true,
  _count: { select: { reservations: true } },
} satisfies Prisma.OfferInclude;

@Injectable()
export class OffersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, data: CreateOfferDto) {
    const business = await this.requireBusiness(userId);
    await this.assertCategory(data.categoryId);

    return this.prisma.offer.create({
      data: {
        title: data.title,
        description: data.description,
        categoryId: data.categoryId,
        originalPrice: data.originalPrice,
        discountedPrice: data.discountedPrice,
        quantity: data.quantity,
        pickupStart: new Date(data.pickupStart),
        pickupEnd: new Date(data.pickupEnd),
        imageUrls: data.imageUrls,
        isActive: data.isActive ?? true,
        businessId: business.id,
      },
      include: OFFER_INCLUDE,
    });
  }

  async findAll(query: ListOffersQuery) {
    const where: Prisma.OfferWhereInput = {
      isActive: true,
      quantity: { gt: 0 },
      pickupEnd: { gte: new Date() },
      business: {
        status: 'APPROVED',
        ...(query.cityId ? { cityId: query.cityId } : {}),
      },
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.businessId ? { businessId: query.businessId } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
              {
                business: {
                  name: { contains: query.q, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    return this.prisma.offer.findMany({
      where,
      include: OFFER_INCLUDE,
      orderBy: [{ pickupStart: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(id: string) {
    const offer = await this.prisma.offer.findUnique({
      where: { id },
      include: OFFER_INCLUDE,
    });

    if (!offer || !offer.isActive || offer.business.status !== 'APPROVED') {
      throw new NotFoundException('Offre introuvable');
    }

    return offer;
  }

  async update(userId: string, id: string, data: UpdateOfferDto) {
    const business = await this.requireBusiness(userId);
    await this.assertOwnership(business.id, id);

    if (data.categoryId !== undefined) {
      await this.assertCategory(data.categoryId);
    }

    return this.prisma.offer.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.categoryId !== undefined
          ? { categoryId: data.categoryId }
          : {}),
        ...(data.originalPrice !== undefined
          ? { originalPrice: data.originalPrice }
          : {}),
        ...(data.discountedPrice !== undefined
          ? { discountedPrice: data.discountedPrice }
          : {}),
        ...(data.quantity !== undefined ? { quantity: data.quantity } : {}),
        ...(data.pickupStart !== undefined
          ? { pickupStart: new Date(data.pickupStart) }
          : {}),
        ...(data.pickupEnd !== undefined
          ? { pickupEnd: new Date(data.pickupEnd) }
          : {}),
        ...(data.imageUrls !== undefined ? { imageUrls: data.imageUrls } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
      include: OFFER_INCLUDE,
    });
  }

  /**
   * Soft-deletes an offer so existing reservations keep their history.
   */
  async deactivate(userId: string, id: string) {
    const business = await this.requireBusiness(userId);
    await this.assertOwnership(business.id, id);

    await this.prisma.offer.update({
      where: { id },
      data: { isActive: false },
    });

    return { success: true };
  }

  async getCategories() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  async getCities() {
    return this.prisma.city.findMany({ orderBy: { name: 'asc' } });
  }

  private async requireBusiness(userId: string) {
    const business = await this.prisma.business.findUnique({
      where: { userId },
      select: { id: true, status: true },
    });

    if (!business) {
      throw new ForbiddenException(
        "Votre compte n'est pas associé à un établissement",
      );
    }

    if (business.status !== 'APPROVED') {
      throw new ForbiddenException(
        "Votre établissement n'est pas encore approuvé par l'équipe Baraka",
      );
    }

    return business;
  }

  private async assertCategory(categoryId: string) {
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new BadRequestException('Catégorie introuvable');
    }
  }

  private async assertOwnership(businessId: string, offerId: string) {
    const offer = await this.prisma.offer.findUnique({
      where: { id: offerId },
      select: { businessId: true },
    });

    if (!offer) {
      throw new NotFoundException('Offre introuvable');
    }

    if (offer.businessId !== businessId) {
      throw new ForbiddenException("Cette offre n'appartient pas à votre établissement");
    }
  }
}
