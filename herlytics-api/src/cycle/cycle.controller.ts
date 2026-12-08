import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { RequestContextMeta } from '../auth/auth.service';
import { CycleService } from './cycle.service';
import { CreateCycleLogDto } from './dto/create-cycle-log.dto';
import { UpdateCycleLogDto } from './dto/update-cycle-log.dto';

@Controller('cycle')
export class CycleController {
  constructor(private readonly cycleService: CycleService) {}

  private extractMeta(req: Request): RequestContextMeta {
    return {
      ipAddress: req.ip ?? req.socket?.remoteAddress ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    };
  }

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    return this.cycleService.listLogs(user.userId);
  }

  @Get('predictions')
  async getPredictions(@CurrentUser() user: AuthenticatedUser) {
    return this.cycleService.getPredictions(user.userId);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCycleLogDto,
    @Req() req: Request,
  ) {
    return this.cycleService.createLog(user.userId, dto, this.extractMeta(req));
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateCycleLogDto,
    @Req() req: Request,
  ) {
    return this.cycleService.updateLog(
      user.userId,
      id,
      dto,
      this.extractMeta(req),
    );
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: Request,
  ) {
    return this.cycleService.deleteLog(user.userId, id, this.extractMeta(req));
  }
}
