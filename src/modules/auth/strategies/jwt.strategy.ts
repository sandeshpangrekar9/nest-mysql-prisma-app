import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { PrismaService } from '../../../database/prisma/prisma.service.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role_id: string;
  permissions: string[];
}

interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    let userId: bigint;

    try {
      userId = BigInt(payload.sub);
    } catch {
      throw new UnauthorizedException('Invalid authentication token');
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        role: true,
      },
    });

    if (!user || user.status !== 'active') {
      throw new UnauthorizedException(
        'User is inactive or does not exist',
      );
    }

    if (!user.role) {
      throw new UnauthorizedException('User role not found');
    }

    const permissions = Array.isArray(user.role.permissions)
      ? user.role.permissions.filter(
          (permission): permission is string =>
            typeof permission === 'string',
        )
      : [];

    return {
      id: user.id.toString(),
      email: user.email,
      name: user.name,
      role_id: user.roleId.toString(),
      permissions,
    };
  }
}