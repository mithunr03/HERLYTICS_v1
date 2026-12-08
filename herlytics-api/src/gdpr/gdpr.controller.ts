import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { RequestContextMeta } from '../auth/auth.service';
import { REFRESH_COOKIE_NAME } from '../auth/auth.controller';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { GdprService } from './gdpr.service';

@Controller('gdpr')
export class GdprController {
  constructor(
    private readonly gdprService: GdprService,
    private readonly configService: ConfigService,
  ) {}

  private extractMeta(req: Request): RequestContextMeta {
    return {
      ipAddress: req.ip ?? req.socket?.remoteAddress ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    };
  }

  @Get('export')
  async exportData(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="herlytics-personal-data-export.json"',
    );
    return this.gdprService.exportUserData(user.userId, this.extractMeta(req));
  }

  @HttpCode(HttpStatus.OK)
  @Delete('account')
  async deleteAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DeleteAccountDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.gdprService.deleteAccount(
      user.userId,
      dto,
      this.extractMeta(req),
    );

    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure:
        this.configService.get<string>('COOKIE_SECURE', 'true') !== 'false',
      sameSite: 'strict',
      path: '/v1/auth',
    });

    return result;
  }
}
