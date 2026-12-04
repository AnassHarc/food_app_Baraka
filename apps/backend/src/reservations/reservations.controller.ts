import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ReservationsService } from './reservations.service.js';
import {
  createReservationSchema,
  qrCodeSchema,
  reservationIdSchema,
} from './dto/reservations.dto.js';
import type { CreateReservationDto } from './dto/reservations.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/authenticated-user.interface.js';

@ApiTags('reservations')
@Controller('reservations')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  @Roles('CUSTOMER')
  @ApiOperation({ summary: 'Réserver un panier surprise' })
  @ApiResponse({ status: 201, description: 'Réservation créée' })
  @ApiResponse({ status: 400, description: 'Stock insuffisant ou offre expirée' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createReservationSchema }) data: CreateReservationDto,
  ) {
    if (!user.customer) {
      throw new ForbiddenException(
        "Seuls les clients peuvent réserver un panier",
      );
    }

    return this.reservationsService.create(user.customer.id, data);
  }

  @Get('my')
  @Roles('CUSTOMER')
  @ApiOperation({ summary: 'Lister mes réservations' })
  async findMy(@CurrentUser() user: AuthenticatedUser) {
    if (!user.customer) {
      throw new ForbiddenException(
        "Seuls les clients ont des réservations",
      );
    }

    return this.reservationsService.findByCustomer(user.customer.id);
  }

  @Get(':id')
  @ApiOperation({ summary: "Détails d'une réservation" })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: reservationIdSchema }) id: string,
  ) {
    return this.reservationsService.findOne(id, user);
  }

  @Post('validate/:qrCode')
  @Roles('BUSINESS')
  @ApiOperation({ summary: 'Valider la collecte via QR code (partenaire)' })
  async validateQr(
    @CurrentUser() user: AuthenticatedUser,
    @Param('qrCode', { schema: qrCodeSchema }) qrCode: string,
  ) {
    const businessId = user.business?.id ?? user.staff?.businessId;

    if (!businessId) {
      throw new ForbiddenException(
        "Votre compte n'est pas associé à un établissement",
      );
    }

    return this.reservationsService.validateQr(businessId, qrCode);
  }
}
