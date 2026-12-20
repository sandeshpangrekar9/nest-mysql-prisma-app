import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';

import { PrismaService } from '../../database/prisma/prisma.service.js';

import { CreateAddressDto } from './dto/create-address.dto.js';
import { UpdateAddressDto } from './dto/update-address.dto.js';
import { ListAddressesDto } from './dto/list-addresses.dto.js';

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  private toBigInt(id: string): bigint {
    try {
      return BigInt(id);
    } catch {
      throw new NotFoundException('Address not found');
    }
  }

  private mapAddress(address: any) {
    return {
      id: address.id.toString(),
      user_id: address.userId.toString(),
      address_line_1: address.addressLine1,
      address_line_2: address.addressLine2,
      city: address.city,
      state: address.state,
      country: address.country,
      pincode: address.pincode,
      created_by: address.createdBy?.toString() ?? null,
      updated_by: address.updatedBy?.toString() ?? null,
      created_at: address.createdAt,
      updated_at: address.updatedAt,
      user: address.user
        ? {
            id: address.user.id.toString(),
            name: address.user.name,
            email: address.user.email,
            mobile_number: address.user.mobileNumber,
          }
        : null,
    };
  }

  async create(dto: CreateAddressDto, currentUserId: string) {
    const userId = BigInt(dto.user_id);

    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const address = await this.prisma.address.create({
      data: {
        userId,
        addressLine1: dto.address_line_1,
        addressLine2: dto.address_line_2 ?? null,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        pincode: dto.pincode,
        createdBy: BigInt(currentUserId),
        updatedBy: BigInt(currentUserId),
      },
      select: {
        id: true,
      },
    });

    return this.findOne(address.id.toString());
  }

  async findAll(query: ListAddressesDto) {
    const { page, limit, search, user_id } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.AddressWhereInput = {
      ...(user_id && {
        userId: BigInt(user_id),
      }),
      ...(search && {
        OR: [
          { addressLine1: { contains: search } },
          { addressLine2: { contains: search } },
          { city: { contains: search } },
          { state: { contains: search } },
          { country: { contains: search } },
          { pincode: { contains: search } },
        ],
      }),
    };

    const [rows, count] = await this.prisma.$transaction([
      this.prisma.address.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              mobileNumber: true,
            },
          },
        },
        orderBy: {
          id: 'desc',
        },
        take: limit,
        skip,
      }),

      this.prisma.address.count({
        where,
      }),
    ]);

    return {
      data: rows.map((address) => this.mapAddress(address)),
      meta: {
        total: count,
        page,
        limit,
        total_pages: Math.ceil(count / limit),
      },
    };
  }

  async findOne(id: string) {
    const addressId = this.toBigInt(id);

    const address = await this.prisma.address.findUnique({
      where: {
        id: addressId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            mobileNumber: true,
          },
        },
      },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    return this.mapAddress(address);
  }

  async update(
    id: string,
    dto: UpdateAddressDto,
    currentUserId: string,
  ) {
    const addressId = this.toBigInt(id);

    const address = await this.prisma.address.findUnique({
      where: {
        id: addressId,
      },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    if (Object.keys(dto).length === 0) {
      throw new ConflictException('No update fields provided');
    }

    if (dto.user_id) {
      const user = await this.prisma.user.findUnique({
        where: {
          id: BigInt(dto.user_id),
        },
        select: {
          id: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }
    }

    const updateData: Prisma.AddressUncheckedUpdateInput = {
      updatedBy: BigInt(currentUserId),
    };

    if (dto.user_id !== undefined) {
      updateData.userId = BigInt(dto.user_id);
    }

    if (dto.address_line_1 !== undefined) {
      updateData.addressLine1 = dto.address_line_1;
    }

    if (dto.address_line_2 !== undefined) {
      updateData.addressLine2 = dto.address_line_2;
    }

    if (dto.city !== undefined) {
      updateData.city = dto.city;
    }

    if (dto.state !== undefined) {
      updateData.state = dto.state;
    }

    if (dto.country !== undefined) {
      updateData.country = dto.country;
    }

    if (dto.pincode !== undefined) {
      updateData.pincode = dto.pincode;
    }

    await this.prisma.address.update({
      where: {
        id: addressId,
      },
      data: updateData,
    });

    return this.findOne(id);
  }

  async remove(id: string) {
    const addressId = this.toBigInt(id);

    const address = await this.prisma.address.findUnique({
      where: {
        id: addressId,
      },
      select: {
        id: true,
      },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    await this.prisma.address.delete({
      where: {
        id: addressId,
      },
    });

    return {
      message: 'Address deleted successfully',
    };
  }
}