
import { Module } from '@nestjs/common';

import { PrismaModule } from '../../database/prisma/prisma.module.js';

import { FamilyDetailsController } from './family-details.controller.js';
import { FamilyDetailsService } from './family-details.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [FamilyDetailsController],
  providers: [FamilyDetailsService],
  exports: [FamilyDetailsService],
})
export class FamilyDetailsModule {}
