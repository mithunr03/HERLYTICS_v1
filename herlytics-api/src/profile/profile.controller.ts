import { Body, Controller, Get, Patch, Post, Req } from '@nestjs/common';
import { Request } from 'express';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { ConfirmAvatarDto } from './dto/confirm-avatar.dto';
import { PresignAvatarDto } from './dto/presign-avatar.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileService } from './profile.service';

@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  async getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.profileService.getProfile(user.userId);
  }

  @Patch()
  async updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
    @Req() req: Request,
  ) {
    return this.profileService.updateProfile(user.userId, dto, {
      ipAddress: req.ip ?? req.socket?.remoteAddress ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    });
  }

  @Post('avatar/presign')
  async presignAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PresignAvatarDto,
  ) {
    return this.profileService.presignAvatarUpload(user.userId, dto);
  }

  @Patch('avatar')
  async confirmAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ConfirmAvatarDto,
    @Req() req: Request,
  ) {
    return this.profileService.confirmAvatarUpload(user.userId, dto.objectKey, {
      ipAddress: req.ip ?? req.socket?.remoteAddress ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    });
  }

  @Get('avatar')
  async getAvatar(@CurrentUser() user: AuthenticatedUser) {
    return this.profileService.getAvatarUrl(user.userId);
  }
}
