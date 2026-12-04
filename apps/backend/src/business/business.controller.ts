import {
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { BusinessService } from './business.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface.js';
import { offerIdSchema } from '../offers/dto/offers.dto.js';
import { addStaffSchema, staffIdSchema, updateStaffSchema } from './dto/business-staff.dto.js';
import type { AddStaffDto, UpdateStaffDto } from './dto/business-staff.dto.js';

@ApiTags('business')
@Controller('business')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('BUSINESS')
@ApiBearerAuth()
export class BusinessController {
  constructor(private readonly businessService: BusinessService) {}

  @Get('stats')
  @ApiOperation({ summary: "Statistiques du tableau de bord partenaire" })
  async getStats(@CurrentUser() user: AuthenticatedUser) {
    const businessId = user.business?.id ?? user.staff?.businessId;

    if (!businessId) {
      throw new ForbiddenException(
        "Votre compte n'est pas associé à un établissement",
      );
    }

    return this.businessService.getStats(businessId);
  }

  @Get('offers')
  @ApiOperation({ summary: 'Lister les offres de mon établissement' })
  async getMyOffers(@CurrentUser() user: AuthenticatedUser) {
    const businessId = user.business?.id ?? user.staff?.businessId;

    if (!businessId) {
      throw new ForbiddenException(
        "Votre compte n'est pas associé à un établissement",
      );
    }

    return this.businessService.getMyOffers(businessId);
  }

  @Get('offers/:id')
  @ApiOperation({ summary: "Détails d'une de mes offres" })
  async getOffer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: offerIdSchema }) id: string,
  ) {
    const businessId = user.business?.id ?? user.staff?.businessId;

    if (!businessId) {
      throw new ForbiddenException(
        "Votre compte n'est pas associé à un établissement",
      );
    }

    return this.businessService.getOffer(businessId, id);
  }

  @Get('orders')
  @ApiOperation({ summary: 'Lister les réservations de mon établissement' })
  async getOrders(@CurrentUser() user: AuthenticatedUser) {
    const businessId = user.business?.id ?? user.staff?.businessId;

    if (!businessId) {
      throw new ForbiddenException(
        "Votre compte n'est pas associé à un établissement",
      );
    }

    return this.businessService.getOrders(businessId);
  }

  @Get('staff')
  @ApiOperation({ summary: 'Lister le personnel de mon établissement' })
  async getStaff(@CurrentUser() user: AuthenticatedUser) {
    const businessId = user.business?.id ?? user.staff?.businessId;

    if (!businessId) {
      throw new ForbiddenException(
        "Votre compte n'est pas associé à un établissement",
      );
    }

    return this.businessService.getStaff(businessId);
  }

  @Post('staff')
  @ApiOperation({ summary: 'Ajouter un membre du personnel' })
  async addStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: addStaffSchema }) data: AddStaffDto,
  ) {
    if (!user.business) {
      throw new ForbiddenException(
        "Votre compte n'est pas associé à un établissement",
      );
    }

    return this.businessService.addStaff(user.business.id, data);
  }

  @Patch('staff/:id')
  @ApiOperation({ summary: 'Modifier un membre du personnel' })
  async updateStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: staffIdSchema }) id: string,
    @Body({ schema: updateStaffSchema }) data: UpdateStaffDto,
  ) {
    if (!user.business) {
      throw new ForbiddenException(
        "Votre compte n'est pas associé à un établissement",
      );
    }

    return this.businessService.updateStaff(user.business.id, id, data);
  }

  @Delete('staff/:id')
  @ApiOperation({ summary: 'Retirer un membre du personnel' })
  async deleteStaff(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: staffIdSchema }) id: string,
  ) {
    if (!user.business) {
      throw new ForbiddenException(
        "Votre compte n'est pas associé à un établissement",
      );
    }

    return this.businessService.deleteStaff(user.business.id, id);
  }
}
