import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../decorators/current-user.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthenticatedUser | undefined;
    if (!user?.userId) {
      throw new ForbiddenException('Insufficient permissions.');
    }

    // Re-verify live role & active status from DB so demoted/disabled admins are blocked immediately.
    const dbUser = await this.prisma.user.findUnique({
      where: { id: user.userId },
      select: { role: true, deletedAt: true },
    });

    if (!dbUser || dbUser.deletedAt !== null) {
      throw new ForbiddenException('Account is inactive.');
    }

    if (!requiredRoles.includes(dbUser.role)) {
      throw new ForbiddenException('Admin access required.');
    }

    return true;
  }
}
