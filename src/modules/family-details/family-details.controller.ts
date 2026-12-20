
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

import { FamilyDetailsService } from './family-details.service.js';

import { CreateFamilyDetailsDto } from './dto/create-family-details.dto.js';
import { UpdateFamilyDetailsDto } from './dto/update-family-details.dto.js';
import { ListFamilyDetailsDto } from './dto/list-family-details.dto.js';

import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

import type { AuthenticatedUser } from '../auth/strategies/jwt.strategy.js';

@Controller('family-details')
export class FamilyDetailsController {
  constructor(
    private readonly familyDetailsService: FamilyDetailsService,
  ) {}

  @Post()
  @Permissions('family_details.create')
  create(
    @Body() dto: CreateFamilyDetailsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.familyDetailsService.create(dto, user.id);
  }

  @Get()
  @Permissions('family_details.view')
  findAll(@Query() query: ListFamilyDetailsDto) {
    return this.familyDetailsService.findAll(query);
  }

  @Get(':id')
  @Permissions('family_details.view')
  findOne(@Param('id') id: string) {
    return this.familyDetailsService.findOne(id);
  }

  @Patch(':id')
  @Permissions('family_details.update')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateFamilyDetailsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.familyDetailsService.update(
      id,
      dto,
      user.id,
    );
  }

  @Delete(':id')
  @Permissions('family_details.delete')
  remove(@Param('id') id: string) {
    return this.familyDetailsService.remove(id);
  }
}
