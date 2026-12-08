import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { AssessmentService } from './assessment.service';
import { SubmitAssessmentDto } from './dto/submit-assessment.dto';

@Controller('assessment')
export class AssessmentController {
  constructor(private readonly assessmentService: AssessmentService) {}

  @Throttle({ assessment: { limit: 5, ttl: 3_600_000 } })
  @Post('submit')
  async submit(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubmitAssessmentDto,
    @Req() req: Request,
  ) {
    return this.assessmentService.submitAssessment(user.userId, dto, {
      ipAddress: req.ip ?? req.socket?.remoteAddress ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    });
  }

  @Get('latest')
  async getLatest(@CurrentUser() user: AuthenticatedUser) {
    return this.assessmentService.getLatestAssessment(user.userId);
  }

  @Get(':id/report')
  async downloadReport(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const pdfBuffer = await this.assessmentService.generateAssessmentReportPdf(
      user.userId,
      id,
      {
        ipAddress: req.ip ?? req.socket?.remoteAddress ?? null,
        userAgent: req.headers['user-agent'] ?? null,
      },
    );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="herlytics-assessment-${id}.pdf"`,
      'Cache-Control': 'no-store',
    });
    res.send(pdfBuffer);
  }
}
