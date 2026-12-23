import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { RequestContextMeta } from '../auth/auth.service';
import { PhiEncryptionService } from '../common/crypto/phi-encryption.service';
import { PrismaService } from '../prisma/prisma.service';
import { SubmitAssessmentDto } from './dto/submit-assessment.dto';
import {
  ASSESSMENT_SCHEMA_VERSION,
  ASSESSMENT_SCORING_VERSION,
  calculateGuidelineAssessmentResult,
} from './scoring/guideline-scoring.engine';
import {
  AssessmentDataInput,
  RiskPredictionResultOutput,
} from './types/assessment.types';

/**
 * Inverse of the risk screening score so higher screening risk yields a lower
 * wellness score and lower screening risk yields a higher wellness score.
 */
export function calculateWellnessScore(riskScorePercentage: number): number {
  const clampedRisk = Math.max(0, Math.min(100, riskScorePercentage));
  return Math.round(100 - clampedRisk);
}

@Injectable()
export class AssessmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly phiEncryption: PhiEncryptionService,
    private readonly auditService: AuditService,
  ) {}

  async submitAssessment(
    userId: string,
    dto: SubmitAssessmentDto,
    meta: RequestContextMeta,
  ) {
    const computedResult = calculateGuidelineAssessmentResult(dto);
    const encryptedAnswers = this.phiEncryption.encryptJson(dto);
    const encryptedResult = this.phiEncryption.encryptJson(computedResult);

    const created = await this.prisma.$transaction(async (tx) => {
      const submission = await tx.assessmentSubmission.create({
        data: {
          userId,
          schemaVersion: ASSESSMENT_SCHEMA_VERSION,
          scoringVersion: ASSESSMENT_SCORING_VERSION,
          encryptedAnswers,
          result: {
            create: {
              scoringVersion: ASSESSMENT_SCORING_VERSION,
              screeningCategory: computedResult.screeningCategory,
              riskCategory: computedResult.riskCategory,
              numericScore: computedResult.numericScreeningScore,
              disclaimer: computedResult.disclaimer,
              encryptedResult,
            },
          },
        },
        include: {
          result: true,
        },
      });

      const wellnessScore = calculateWellnessScore(computedResult.scorePercentage);

      await tx.userProfile?.updateMany?.({
        where: { userId },
        data: {
          age: dto.age > 0 ? dto.age : undefined,
          heightCm: dto.heightCm > 0 ? dto.heightCm : undefined,
          weightKg: dto.weightKg > 0 ? dto.weightKg : undefined,
          wellnessScore,
        },
      });

      return submission;
    });

    await this.auditService.log({
      userId,
      assessmentId: created.id,
      action: 'assessment.submitted',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: {
        schemaVersion: created.schemaVersion,
        scoringVersion: created.scoringVersion,
        screeningCategory: computedResult.screeningCategory,
      },
    });

    return {
      submissionId: created.id,
      schemaVersion: created.schemaVersion,
      scoringVersion: created.scoringVersion,
      submittedAt: created.submittedAt,
      result: computedResult,
    };
  }

  async getLatestAssessment(userId: string) {
    const latest = await this.prisma.assessmentSubmission.findFirst({
      where: { userId },
      orderBy: { submittedAt: 'desc' },
      include: { result: true },
    });

    if (!latest || !latest.result) {
      throw new NotFoundException('No assessment submissions found.');
    }

    const submission = this.phiEncryption.decryptJson<AssessmentDataInput>(
      latest.encryptedAnswers,
    );
    const result = this.phiEncryption.decryptJson<RiskPredictionResultOutput>(
      latest.result.encryptedResult,
    );

    return {
      submissionId: latest.id,
      schemaVersion: latest.schemaVersion,
      scoringVersion: latest.scoringVersion,
      submittedAt: latest.submittedAt,
      submission,
      result,
    };
  }

  async generateAssessmentReportPdf(
    userId: string,
    assessmentId: string,
    meta: RequestContextMeta,
  ): Promise<Buffer> {
    const record = await this.prisma.assessmentSubmission.findFirst({
      where: { id: assessmentId, userId },
      include: { result: true },
    });

    if (!record || !record.result) {
      throw new NotFoundException('Assessment submission not found.');
    }

    const result = this.phiEncryption.decryptJson<RiskPredictionResultOutput>(
      record.result.encryptedResult,
    );

    const pdfModule = await import('pdfkit');
    const PDFDocument = (pdfModule.default ?? pdfModule) as unknown as new (
      options?: PDFKit.PDFDocumentOptions,
    ) => PDFKit.PDFDocument;

    const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc
        .fontSize(20)
        .fillColor('#8A3B4D')
        .text('HerLytics — Wellness & Symptom Screening Report');
      doc.moveDown(0.5);
      doc
        .fontSize(10)
        .fillColor('#533E46')
        .text(
          `Submitted: ${record.submittedAt.toISOString()}  |  Schema: ${record.schemaVersion}  |  Scoring: ${record.scoringVersion}`,
        );
      doc.moveDown(1);

      doc
        .fontSize(14)
        .fillColor('#2B1D22')
        .text(`${result.categoryTitle} (${result.numericScreeningScore}/100)`);
      doc
        .fontSize(11)
        .fillColor('#8A3B4D')
        .text(`${result.riskCategory} — ${result.categorySubtitle}`);
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('#2B1D22').text(result.summary);
      doc.moveDown(1);

      doc.fontSize(12).fillColor('#2B1D22').text('Score Breakdown');
      doc.fontSize(10).fillColor('#533E46');
      doc.text(
        `• Ovulatory Patterns: ${result.scoreBreakdown.ovulatory.score} / ${result.scoreBreakdown.ovulatory.maxScore}`,
      );
      doc.text(
        `• Clinical Androgen Signs: ${result.scoreBreakdown.androgen.score} / ${result.scoreBreakdown.androgen.maxScore}`,
      );
      doc.text(
        `• Metabolic & Family Context: ${result.scoreBreakdown.metabolic.score} / ${result.scoreBreakdown.metabolic.maxScore}`,
      );
      doc.text(
        `• Lifestyle & Wellbeing: ${result.scoreBreakdown.lifestyle.score} (strictly 0 points)`,
      );
      doc.moveDown(1);

      if (result.factorsToDiscuss.length > 0) {
        doc
          .fontSize(12)
          .fillColor('#2B1D22')
          .text('Suggested Questions for Your Doctor');
        doc.fontSize(10).fillColor('#533E46');
        for (const item of result.factorsToDiscuss) {
          doc.text(`${item.category}: ${item.observation}`);
          for (const q of item.suggestedQuestions) {
            doc.text(`  - ${q}`);
          }
        }
        doc.moveDown(1);
      }

      doc.fontSize(9).fillColor('#866F78').text(`Disclaimer: ${result.disclaimer}`);
      doc.end();
    });

    await this.auditService.log({
      userId,
      assessmentId: record.id,
      action: 'assessment.report_downloaded',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return pdfBuffer;
  }
}
