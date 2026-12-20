
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma/prisma.service.js';

import { CreateFamilyDetailsDto } from './dto/create-family-details.dto.js';
import { UpdateFamilyDetailsDto } from './dto/update-family-details.dto.js';
import { ListFamilyDetailsDto } from './dto/list-family-details.dto.js';

const familyDetailsSelect = {
  id: true,
  userId: true,
  fatherName: true,
  motherName: true,
  maritalStatus: true,
  spouseName: true,
  createdBy: true,
  updatedBy: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      mobileNumber: true,
    },
  },
} satisfies Prisma.FamilyDetailSelect;

type FamilyDetailsWithUser = Prisma.FamilyDetailGetPayload<{
  select: typeof familyDetailsSelect;
}>;

@Injectable()
export class FamilyDetailsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  private toBigInt(id: string): bigint {
    try {
      return BigInt(id);
    } catch {
      throw new NotFoundException('Family details not found');
    }
  }

  private mapFamilyDetails(
    familyDetails: FamilyDetailsWithUser,
  ) {
    return {
      id: familyDetails.id.toString(),
      user_id: familyDetails.userId.toString(),
      father_name: familyDetails.fatherName,
      mother_name: familyDetails.motherName,
      marital_status: familyDetails.maritalStatus,
      spouse_name: familyDetails.spouseName,
      created_by: familyDetails.createdBy?.toString() ?? null,
      updated_by: familyDetails.updatedBy?.toString() ?? null,
      created_at: familyDetails.createdAt,
      updated_at: familyDetails.updatedAt,
      user: {
        id: familyDetails.user.id.toString(),
        name: familyDetails.user.name,
        email: familyDetails.user.email,
        mobile_number: familyDetails.user.mobileNumber,
      },
    };
  }

  private handleUniqueConstraintError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'Family details already exist for this user',
      );
    }

    throw error;
  }

  async create(
    dto: CreateFamilyDetailsDto,
    currentUserId: string,
  ) {
    const userId = BigInt(dto.user_id);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    try {
      const familyDetails = await this.prisma.familyDetail.create({
        data: {
          userId,
          fatherName: dto.father_name ?? null,
          motherName: dto.mother_name ?? null,
          maritalStatus: dto.marital_status ?? null,
          spouseName: dto.spouse_name ?? null,
          createdBy: BigInt(currentUserId),
          updatedBy: BigInt(currentUserId),
        },
        select: { id: true },
      });

      return this.findOne(familyDetails.id.toString());
    } catch (error) {
      this.handleUniqueConstraintError(error);
    }
  }

  async findAll(query: ListFamilyDetailsDto) {
    const {
      page,
      limit,
      search,
      user_id,
      marital_status,
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.FamilyDetailWhereInput = {
      ...(user_id && {
        userId: BigInt(user_id),
      }),
      ...(marital_status && {
        maritalStatus: marital_status,
      }),
      ...(search && {
        OR: [
          { fatherName: { contains: search } },
          { motherName: { contains: search } },
          { spouseName: { contains: search } },
        ],
      }),
    };

    const [rows, count] = await this.prisma.$transaction([
      this.prisma.familyDetail.findMany({
        where,
        select: familyDetailsSelect,
        orderBy: { id: 'desc' },
        take: limit,
        skip,
      }),
      this.prisma.familyDetail.count({ where }),
    ]);

    return {
      data: rows.map((familyDetails) =>
        this.mapFamilyDetails(familyDetails),
      ),
      meta: {
        total: count,
        page,
        limit,
        total_pages: Math.ceil(count / limit),
      },
    };
  }

  async findOne(id: string) {
    const familyDetailsId = this.toBigInt(id);

    const familyDetails = await this.prisma.familyDetail.findUnique({
      where: { id: familyDetailsId },
      select: familyDetailsSelect,
    });

    if (!familyDetails) {
      throw new NotFoundException('Family details not found');
    }

    return this.mapFamilyDetails(familyDetails);
  }

  async update(
    id: string,
    dto: UpdateFamilyDetailsDto,
    currentUserId: string,
  ) {
    const familyDetailsId = this.toBigInt(id);

    const existingFamilyDetails =
      await this.prisma.familyDetail.findUnique({
        where: { id: familyDetailsId },
        select: { id: true },
      });

    if (!existingFamilyDetails) {
      throw new NotFoundException('Family details not found');
    }

    if (Object.keys(dto).length === 0) {
      throw new ConflictException('No update fields provided');
    }

    if (dto.user_id !== undefined) {
      const user = await this.prisma.user.findUnique({
        where: { id: BigInt(dto.user_id) },
        select: { id: true },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }
    }

    const updateData: Prisma.FamilyDetailUncheckedUpdateInput = {
      updatedBy: BigInt(currentUserId),
    };

    if (dto.user_id !== undefined) {
      updateData.userId = BigInt(dto.user_id);
    }

    if (dto.father_name !== undefined) {
      updateData.fatherName = dto.father_name;
    }

    if (dto.mother_name !== undefined) {
      updateData.motherName = dto.mother_name;
    }

    if (dto.marital_status !== undefined) {
      updateData.maritalStatus = dto.marital_status;
    }

    if (dto.spouse_name !== undefined) {
      updateData.spouseName = dto.spouse_name;
    }

    try {
      await this.prisma.familyDetail.update({
        where: { id: familyDetailsId },
        data: updateData,
      });

      return this.findOne(id);
    } catch (error) {
      this.handleUniqueConstraintError(error);
    }
  }

  async remove(id: string) {
    const familyDetailsId = this.toBigInt(id);

    const familyDetails = await this.prisma.familyDetail.findUnique({
      where: { id: familyDetailsId },
      select: { id: true },
    });

    if (!familyDetails) {
      throw new NotFoundException('Family details not found');
    }

    await this.prisma.familyDetail.delete({
      where: { id: familyDetailsId },
    });

    return {
      message: 'Family details deleted successfully',
    };
  }
}
