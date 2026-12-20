
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { AddressesService } from './addresses.service.js';

import { CreateAddressDto } from './dto/create-address.dto.js';
import { UpdateAddressDto } from './dto/update-address.dto.js';
import { ListAddressesDto } from './dto/list-addresses.dto.js';

import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

import type { AuthenticatedUser } from '../auth/strategies/jwt.strategy.js';

@Controller('addresses')
export class AddressesController {
  constructor(
    private readonly addressesService: AddressesService,
  ) {}

  @Post()
  @Permissions('addresses.create')
  create(
    @Body() dto: CreateAddressDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.addressesService.create(dto, user.id);
  }

  @Get()
  @Permissions('addresses.view')
  findAll(@Query() query: ListAddressesDto) {
    return this.addressesService.findAll(query);
  }

  @Get(':id')
  @Permissions('addresses.view')
  findOne(@Param('id') id: string) {
    return this.addressesService.findOne(id);
  }

  @Patch(':id')
  @Permissions('addresses.update')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.addressesService.update(
      id,
      dto,
      user.id,
    );
  }

  @Delete(':id')
  @Permissions('addresses.delete')
  remove(@Param('id') id: string) {
    return this.addressesService.remove(id);
  }
}
