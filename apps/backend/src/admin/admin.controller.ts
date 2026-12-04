import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminService } from './admin.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import {
  adminIdSchema,
  adminListQuerySchema,
  businessStatusFilterSchema,
  createCitySchema,
  offersFilterSchema,
  ordersFilterSchema,
  updateBusinessStatusSchema,
  updateOfferModerationSchema,
} from './dto/admin.dto.js';
import type {
  AdminListQuery,
  BusinessStatusFilter,
  CreateCityDto,
  OffersFilter,
  OrdersFilter,
  UpdateBusinessStatusDto,
  UpdateOfferModerationDto,
} from './dto/admin.dto.js';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  @ApiOperation({ summary: "Statistiques globales de la plateforme" })
  async getStats() {
    return this.adminService.getStats();
  }

  @Get('businesses')
  @ApiOperation({ summary: 'Lister les établissements partenaires' })
  async listBusinesses(
    @Query({ schema: businessStatusFilterSchema })
    query: BusinessStatusFilter,
  ) {
    return this.adminService.listBusinesses(query);
  }

  @Patch('businesses/:id/status')
  @ApiOperation({ summary: 'Approuver ou refuser un établissement' })
  async updateBusinessStatus(
    @Param('id', { schema: adminIdSchema }) id: string,
    @Body({ schema: updateBusinessStatusSchema })
    data: UpdateBusinessStatusDto,
  ) {
    return this.adminService.updateBusinessStatus(id, data);
  }

  @Get('customers')
  @ApiOperation({ summary: 'Lister les clients' })
  async listCustomers(
    @Query({ schema: adminListQuerySchema }) query: AdminListQuery,
  ) {
    return this.adminService.listCustomers(query);
  }

  @Get('orders')
  @ApiOperation({ summary: 'Lister les réservations de la plateforme' })
  async listOrders(
    @Query({ schema: ordersFilterSchema }) query: OrdersFilter,
  ) {
    return this.adminService.listOrders(query);
  }

  @Get('offers')
  @ApiOperation({ summary: 'Lister les offres pour modération' })
  async listOffers(
    @Query({ schema: offersFilterSchema }) query: OffersFilter,
  ) {
    return this.adminService.listOffers(query);
  }

  @Patch('offers/:id')
  @ApiOperation({ summary: "Activer ou retirer une offre de la vente" })
  async moderateOffer(
    @Param('id', { schema: adminIdSchema }) id: string,
    @Body({ schema: updateOfferModerationSchema })
    data: UpdateOfferModerationDto,
  ) {
    return this.adminService.moderateOffer(id, data.isActive);
  }

  @Get('cities')
  @ApiOperation({ summary: 'Lister les villes' })
  async listCities() {
    return this.adminService.listCities();
  }

  @Post('cities')
  @ApiOperation({ summary: 'Ajouter une ville' })
  async createCity(
    @Body({ schema: createCitySchema }) data: CreateCityDto,
  ) {
    return this.adminService.createCity(data);
  }

  @Get('finances')
  @ApiOperation({ summary: 'Aperçu financier de la plateforme' })
  async getFinances() {
    return this.adminService.getFinances();
  }

  @Get('reviews')
  @ApiOperation({ summary: 'Lister les avis clients' })
  async listReviews() {
    return this.adminService.listReviews();
  }
}
