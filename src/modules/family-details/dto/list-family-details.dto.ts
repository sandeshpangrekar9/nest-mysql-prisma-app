
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ListFamilyDetailsDto {
  @ApiPropertyOptional({
    example: 1,
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  @ApiPropertyOptional({
    example: 'Rajesh',
    description: 'Search by father, mother or spouse name',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    example: '2',
    description: 'Filter by user ID',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d+$/)
  user_id?: string;

  @ApiPropertyOptional({
    example: 'married',
    enum: ['single', 'married', 'divorced', 'widowed'],
  })
  @IsOptional()
  @IsString()
  @IsIn(['single', 'married', 'divorced', 'widowed'])
  marital_status?: string;
}
