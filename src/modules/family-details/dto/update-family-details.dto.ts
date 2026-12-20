
import { PartialType } from '@nestjs/swagger';

import { CreateFamilyDetailsDto } from './create-family-details.dto.js';

export class UpdateFamilyDetailsDto extends PartialType(
  CreateFamilyDetailsDto,
) {}
