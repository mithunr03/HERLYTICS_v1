import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { RequestContextMeta } from '../auth/auth.service';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminService } from './admin.service';
import {
  AdminAuditLogsQueryDto,
  AdminPaginationQueryDto,
} from './dto/admin-query.dto';

@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  private extractMeta(req: Request): RequestContextMeta {
    return {
      ipAddress: req.ip ?? req.socket?.remoteAddress ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    };
  }

  @Get('users')
  async listUsers(@Query() query: AdminPaginationQueryDto) {
    return this.adminService.listUsers(query);
  }

  @Patch('users/:id/disable')
  async disableUser(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) targetUserId: string,
    @Req() req: Request,
  ) {
    return this.adminService.disableUser(
      admin.userId,
      targetUserId,
      this.extractMeta(req),
    );
  }

  @Delete('users/:id')
  async forceDeleteUser(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) targetUserId: string,
    @Req() req: Request,
  ) {
    return this.adminService.forceDeleteUser(
      admin.userId,
      targetUserId,
      this.extractMeta(req),
    );
  }

  @Get('analytics')
  async getAnalytics() {
    return this.adminService.getAnonymizedAnalytics();
  }

  @Get('audit-logs')
  async listAuditLogs(@Query() query: AdminAuditLogsQueryDto) {
    return this.adminService.listAuditLogs(query);
  }
}
