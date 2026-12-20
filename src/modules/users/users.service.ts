import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '../../generated/prisma/client.js';
import bcrypt from 'bcrypt';

import { PrismaService } from '../../database/prisma/prisma.service.js';

import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { ListUsersDto } from './dto/list-users.dto.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private get bcryptRounds(): number {
    return Number(this.configService.get<string>('BCRYPT_ROUNDS') ?? 12);
  }

  private toBigInt(id: string): bigint {
    try {
      return BigInt(id);
    } catch {
      throw new NotFoundException('User not found');
    }
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }

  async create(dto: CreateUserDto, currentUserId: string) {
    const roleId = this.toBigInt(dto.role_id);

    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    if (role.isSystem) {
      throw new ForbiddenException('Cannot assign a system role');
    }

    const password = await bcrypt.hash(
      dto.password,
      this.bcryptRounds,
    );

    try {
      const user = await this.prisma.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          password,
          roleId,
          mobileNumber: dto.mobile_number ?? null,
          status: dto.status ?? 'active',
          createdBy: BigInt(currentUserId),
          updatedBy: BigInt(currentUserId),
        },
        select: {
          id: true,
        },
      });

      return this.findOne(user.id.toString());
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('Email already exists');
      }

      throw error;
    }
  }

  async findAll(query: ListUsersDto) {
    const { page, limit, search, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      ...(search && {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
        ],
      }),
      ...(status && { status }),
    };

    const [rows, count] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          roleId: true,
          name: true,
          email: true,
          mobileNumber: true,
          status: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
          role: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          id: 'desc',
        },
        take: limit,
        skip,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: rows.map((user) => ({
        id: user.id.toString(),
        role_id: user.roleId.toString(),
        name: user.name,
        email: user.email,
        mobile_number: user.mobileNumber,
        status: user.status,
        created_by: user.createdBy?.toString() ?? null,
        updated_by: user.updatedBy?.toString() ?? null,
        created_at: user.createdAt,
        updated_at: user.updatedAt,
        role: user.role
          ? {
              id: user.role.id.toString(),
              name: user.role.name,
            }
          : null,
      })),
      meta: {
        total: count,
        page,
        limit,
        total_pages: Math.ceil(count / limit),
      },
    };
  }

  async findOne(id: string) {
    const userId = this.toBigInt(id);

    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        roleId: true,
        name: true,
        email: true,
        mobileNumber: true,
        status: true,
        createdBy: true,
        updatedBy: true,
        createdAt: true,
        updatedAt: true,
        role: {
          select: {
            id: true,
            name: true,
            permissions: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id.toString(),
      role_id: user.roleId.toString(),
      name: user.name,
      email: user.email,
      mobile_number: user.mobileNumber,
      status: user.status,
      created_by: user.createdBy?.toString() ?? null,
      updated_by: user.updatedBy?.toString() ?? null,
      created_at: user.createdAt,
      updated_at: user.updatedAt,
      role: user.role
        ? {
            id: user.role.id.toString(),
            name: user.role.name,
            permissions: user.role.permissions,
          }
        : null,
    };
  }

  async update(
    id: string,
    dto: UpdateUserDto,
    currentUserId: string,
  ) {
    const userId = this.toBigInt(id);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const currentRole = await this.prisma.role.findUnique({
      where: { id: user.roleId },
    });

    if (currentRole?.isSystem) {
      throw new ForbiddenException(
        'System administrator cannot be modified',
      );
    }

    if (Object.keys(dto).length === 0) {
      throw new ConflictException('No update fields provided');
    }

    if (dto.role_id) {
      const newRole = await this.prisma.role.findUnique({
        where: {
          id: this.toBigInt(dto.role_id),
        },
      });

      if (!newRole) {
        throw new NotFoundException('Role not found');
      }

      if (newRole.isSystem) {
        throw new ForbiddenException('Cannot assign a system role');
      }
    }

    const updateData: Prisma.UserUncheckedUpdateInput = {
      updatedBy: BigInt(currentUserId),
    };

    if (dto.name !== undefined) {
      updateData.name = dto.name;
    }

    if (dto.email !== undefined) {
      updateData.email = dto.email;
    }

    if (dto.mobile_number !== undefined) {
      updateData.mobileNumber = dto.mobile_number;
    }

    if (dto.status !== undefined) {
      updateData.status = dto.status;
    }

    if (dto.role_id !== undefined) {
      updateData.roleId = BigInt(dto.role_id);
    }

    if (dto.password) {
      updateData.password = await bcrypt.hash(
        dto.password,
        this.bcryptRounds,
      );
    }

    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: updateData,
      });

      return this.findOne(id);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('Email already exists');
      }

      throw error;
    }
  }

  async remove(id: string, currentUserId: string) {
    const userId = this.toBigInt(id);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.id.toString() === currentUserId) {
      throw new ForbiddenException(
        'You cannot delete your own account',
      );
    }

    const role = await this.prisma.role.findUnique({
      where: { id: user.roleId },
    });

    if (role?.isSystem) {
      throw new ForbiddenException(
        'System administrator cannot be deleted',
      );
    }

    await this.prisma.user.delete({
      where: { id: userId },
    });

    return {
      message: 'User deleted successfully',
    };
  }
}