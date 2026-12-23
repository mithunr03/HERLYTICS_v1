import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { AuthService, RequestContextMeta } from './auth.service';
import { Public } from './decorators/public.decorator';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { GoogleLoginDto } from './dto/google-login.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';

export const REFRESH_COOKIE_NAME = 'herlytics_refresh_token';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private extractMeta(req: Request): RequestContextMeta {
    return {
      ipAddress: req.ip ?? req.socket?.remoteAddress ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    };
  }

  private getRefreshCookieOptions() {
    const ttlDays = this.configService.get<number>('JWT_REFRESH_TTL_DAYS', 7);
    const cookieSecure =
      this.configService.get<string>('COOKIE_SECURE', 'true') !== 'false';

    return {
      httpOnly: true,
      secure: cookieSecure,
      sameSite: 'strict' as const,
      path: '/v1/auth',
      maxAge: ttlDays * 24 * 60 * 60 * 1000,
    };
  }

  @Public()
  @Throttle({ auth: { limit: 10, ttl: 900_000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto, @Req() req: Request) {
    return this.authService.register(dto, this.extractMeta(req));
  }

  @Public()
  @Throttle({ auth: { limit: 10, ttl: 900_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, this.extractMeta(req));
    res.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshToken,
      this.getRefreshCookieOptions(),
    );

    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Public()
  @Throttle({ auth: { limit: 10, ttl: 900_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('google')
  async googleLogin(
    @Body() dto: GoogleLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.googleLogin(
      dto,
      this.extractMeta(req),
    );
    res.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshToken,
      this.getRefreshCookieOptions(),
    );

    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Public()
  @Throttle({ auth: { limit: 10, ttl: 900_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawCookie = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;

    try {
      const result = await this.authService.refresh(
        rawCookie,
        this.extractMeta(req),
      );

      res.cookie(
        REFRESH_COOKIE_NAME,
        result.refreshToken,
        this.getRefreshCookieOptions(),
      );

      return { accessToken: result.accessToken };
    } catch (error) {
      res.clearCookie(REFRESH_COOKIE_NAME, {
        httpOnly: true,
        secure:
          this.configService.get<string>('COOKIE_SECURE', 'true') !== 'false',
        sameSite: 'strict',
        path: '/v1/auth',
      });
      throw error;
    }
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Delete('session')
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawCookie = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;

    await this.authService.logout(rawCookie, this.extractMeta(req));

    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure:
        this.configService.get<string>('COOKIE_SECURE', 'true') !== 'false',
      sameSite: 'strict',
      path: '/v1/auth',
    });

    return { message: 'Signed out successfully.' };
  }

  @Public()
  @Throttle({ auth: { limit: 10, ttl: 900_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('verify-email')
  async verifyEmail(@Body() dto: VerifyEmailDto, @Req() req: Request) {
    return this.authService.verifyEmail(dto, this.extractMeta(req));
  }

  @Public()
  @Throttle({ auth: { limit: 10, ttl: 900_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto, @Req() req: Request) {
    return this.authService.forgotPassword(dto, this.extractMeta(req));
  }

  @Public()
  @Throttle({ auth: { limit: 10, ttl: 900_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto, @Req() req: Request) {
    return this.authService.resetPassword(dto, this.extractMeta(req));
  }
}
