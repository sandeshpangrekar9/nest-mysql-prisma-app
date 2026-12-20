
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';

import { PrismaService } from '../../database/prisma/prisma.service.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { QueryRolesDto } from './dto/query-roles.dto.js';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  private serializeRole<T extends {
    id: bigint;
    createdBy: bigint | null;
    updatedBy: bigint | null;
  }>(role: T) {
    return {
      ...role,
      id: role.id.toString(),
      createdBy: role.createdBy?.toString() ?? null,
      updatedBy: role.updatedBy?.toString() ?? null,
    };
  }

  async create(dto: CreateRoleDto) {
    try {
      const role = await this.prisma.role.create({
        data: {
          name: dto.name,
          permissions: dto.permissions ?? [],
        },
      });

      return this.serializeRole(role);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Role name already exists');
      }

      throw error;
    }
  }

  async findAll(query: QueryRolesDto) {
    const {
      page,
      limit,
      search,
      sortBy,
      sortOrder,
    } = query;

    const where: Prisma.RoleWhereInput = search
      ? {
          name: {
            contains: search,
          },
        }
      : {};

    const [roles, total] = await this.prisma.$transaction([
      this.prisma.role.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder,
        },
      }),
      this.prisma.role.count({ where }),
    ]);

    return {
      data: roles.map((role) => this.serializeRole(role)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: bigint) {
    const role = await this.prisma.role.findUnique({
      where: { id },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return this.serializeRole(role);
  }

  async update(id: bigint, dto: UpdateRoleDto) {
    try {
      const role = await this.prisma.role.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.permissions !== undefined && {
            permissions: dto.permissions,
          }),
        },
      });

      return this.serializeRole(role);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === 'P2025') {
          throw new NotFoundException('Role not found');
        }

        if (error.code === 'P2002') {
          throw new ConflictException('Role name already exists');
        }
      }

      throw error;
    }
  }

  async remove(id: bigint) {
    try {
      const role = await this.prisma.role.delete({
        where: { id },
      });

      return {
        id: role.id.toString(),
        message: 'Role deleted successfully',
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === 'P2025') {
          throw new NotFoundException('Role not found');
        }

        if (error.code === 'P2003') {
          throw new ConflictException(
            'Cannot delete role because users are assigned to it',
          );
        }
      }

      throw error;
    }
  }
}
