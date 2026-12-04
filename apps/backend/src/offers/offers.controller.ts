import {
  Body,
  Controller,
  Delete,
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
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface.js';
import { OffersService } from './offers.service.js';
import {
  createOfferSchema,
  listOffersQuerySchema,
  offerIdSchema,
  updateOfferSchema,
} from './dto/offers.dto.js';
import type {
  CreateOfferDto,
  ListOffersQuery,
  UpdateOfferDto,
} from './dto/offers.dto.js';

@ApiTags('offers')
@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les offres actives à proximité' })
  async findAll(
    @Query({ schema: listOffersQuerySchema }) query: ListOffersQuery,
  ) {
    return this.offersService.findAll(query);
  }

  @Get('categories')
  @ApiOperation({ summary: 'Lister les catégories disponibles' })
  async getCategories() {
    return this.offersService.getCategories();
  }

  @Get('cities')
  @ApiOperation({ summary: 'Lister les villes disponibles' })
  async getCities() {
    return this.offersService.getCities();
  }

  @Get(':id')
  @ApiOperation({ summary: "Détails d'une offre" })
  @ApiResponse({ status: 404, description: 'Offre introuvable' })
  async findOne(@Param('id', { schema: offerIdSchema }) id: string) {
    return this.offersService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('BUSINESS')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Créer un panier surprise (partenaire)' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createOfferSchema }) data: CreateOfferDto,
  ) {
    return this.offersService.create(user.id, data);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('BUSINESS')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mettre à jour une offre (partenaire propriétaire)' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: offerIdSchema }) id: string,
    @Body({ schema: updateOfferSchema }) data: UpdateOfferDto,
  ) {
    return this.offersService.update(user.id, id, data);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('BUSINESS')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Retirer une offre de la vente' })
  async deactivate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: offerIdSchema }) id: string,
  ) {
    return this.offersService.deactivate(user.id, id);
  }
}
