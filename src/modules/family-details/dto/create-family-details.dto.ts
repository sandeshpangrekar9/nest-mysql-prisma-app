
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

export class CreateFamilyDetailsDto {
  @ApiProperty({
    example: '2',
    description: 'ID of the user',
  })
  @IsString()
  @Matches(/^\d+$/)
  user_id: string;

  @ApiPropertyOptional({
    example: 'Rajesh Kumar',
    maxLength: 100,
    nullable: true,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  father_name?: string | null;

  @ApiPropertyOptional({
    example: 'Sunita Kumar',
    maxLength: 100,
    nullable: true,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  mother_name?: string | null;

  @ApiPropertyOptional({
    example: 'married',
    enum: ['single', 'married', 'divorced', 'widowed'],
    nullable: true,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsOptional()
  @IsString()
  @IsIn(['single', 'married', 'divorced', 'widowed'])
  marital_status?: string | null;

  @ApiPropertyOptional({
    example: 'Priya Kumar',
    maxLength: 100,
    nullable: true,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  spouse_name?: string | null;
}
