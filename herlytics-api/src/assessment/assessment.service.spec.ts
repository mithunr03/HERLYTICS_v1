import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PhiEncryptionService } from '../common/crypto/phi-encryption.service';
import {
  AssessmentService,
  calculateWellnessScore,
} from './assessment.service';
import { SubmitAssessmentDto } from './dto/submit-assessment.dto';
import {
  ASSESSMENT_SCHEMA_VERSION,
  ASSESSMENT_SCORING_VERSION,
  MANDATORY_ASSESSMENT_DISCLAIMER,
} from './scoring/guideline-scoring.engine';

describe('AssessmentService', () => {
  let service: AssessmentService;
  let prismaMock: any;
  let phiEncryption: PhiEncryptionService;
  let auditMock: any;

  const sampleDto: SubmitAssessmentDto = {
    age: 26,
    ageGroup: '25-29',
    menarcheAge: 13,
    menarcheStatus: 'started',
    heightCm: 165,
    weightKg: 62,
    weightChangeRecentMonths: 'stable',
    bmi: 22.8,
    cycleRegularity: 'frequent_missed',
    cycleLengthDays: 45,
    cycleLengthCategory: 'long_36_45',
    missedPeriodsGaps: 'gaps_35_to_90',
    patternsChangedOverTime: 'was_regular_now_irregular',
    acneExperience: 'moderate_jawline',
    facialBodyHair: 'moderate_chin_chest_abdomen',
    scalpThinning: 'none_normal',
    priorPCOSEvaluation: 'none',
    bloodGlucoseMetabolic: 'normal_tested',
    familyPCOSDiabetes: 'first_degree_pcos',
    medicalConditionsMedications: {
      onHormonalBirthControl: false,
      hasThyroidCondition: false,
      hasElevatedProlactin: false,
      hasRecentAcuteStressOrWeightLoss: false,
      noneOfAbove: true,
      notSureOrPreferNotToSay: false,
    },
    sleepHoursHabit: '7_to_8_5',
    sleepQualityHabit: 'fair',
    stressLevelCurrent: 'moderate',
    physicalActivityLevel: 'moderate_3_4_days',
    eatingPattern: 'balanced_whole_foods',
  };

  beforeEach(() => {
    const configMock = {
      getOrThrow: jest
        .fn()
        .mockReturnValue(
          '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
        ),
    } as unknown as ConfigService;

    phiEncryption = new PhiEncryptionService(configMock);

    prismaMock = {
      assessmentSubmission: {
        create: jest.fn(),
        findFirst: jest.fn(),
      },
      $transaction: jest.fn(async (cb: any) => cb(prismaMock)),
    };

    auditMock = {
      log: jest.fn().mockResolvedValue(undefined),
    };

    service = new AssessmentService(prismaMock, phiEncryption, auditMock);
  });

  it('scores assessment server-side, encrypts PHI, persists versioned result, and logs audit event', async () => {
    const submittedAt = new Date();
    prismaMock.assessmentSubmission.create.mockImplementation(
      async ({ data }: any) => ({
        id: 'sub-1',
        userId: data.userId,
        schemaVersion: data.schemaVersion,
        scoringVersion: data.scoringVersion,
        submittedAt,
        encryptedAnswers: data.encryptedAnswers,
        result: {
          id: 'res-1',
          ...data.result.create,
        },
      }),
    );

    const response = await service.submitAssessment('user-123', sampleDto, {
      ipAddress: '127.0.0.1',
      userAgent: 'jest',
    });

    expect(response.submissionId).toBe('sub-1');
    expect(response.schemaVersion).toBe(ASSESSMENT_SCHEMA_VERSION);
    expect(response.scoringVersion).toBe(ASSESSMENT_SCORING_VERSION);
    expect(response.result.disclaimer).toBe(MANDATORY_ASSESSMENT_DISCLAIMER);
    expect(response.result.scoreBreakdown.lifestyle.score).toBe(0);
    expect(response.result.screeningCategory).toBe(
      'clinical_evaluation_recommended',
    );
    expect(response.result.numericScreeningScore).toBe(80); // 30 ovulatory + 40 androgen + 10 metabolic

    const createCall = prismaMock.assessmentSubmission.create.mock.calls[0][0];
    expect(createCall.data.userId).toBe('user-123');
    expect(createCall.data.encryptedAnswers).toMatch(/^v1:/);
    expect(createCall.data.result.create.encryptedResult).toMatch(/^v1:/);

    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-123',
        assessmentId: 'sub-1',
        action: 'assessment.submitted',
      }),
    );
  });

  it('decrypts and returns the latest assessment for the authenticated user', async () => {
    const encryptedAnswers = phiEncryption.encryptJson(sampleDto);
    const fakeResult = {
      screeningCategory: 'clinical_evaluation_recommended',
      disclaimer: MANDATORY_ASSESSMENT_DISCLAIMER,
    };
    const encryptedResult = phiEncryption.encryptJson(fakeResult);

    prismaMock.assessmentSubmission.findFirst.mockResolvedValue({
      id: 'sub-1',
      schemaVersion: ASSESSMENT_SCHEMA_VERSION,
      scoringVersion: ASSESSMENT_SCORING_VERSION,
      submittedAt: new Date('2026-12-01T00:00:00Z'),
      encryptedAnswers,
      result: { encryptedResult },
    });

    const latest = await service.getLatestAssessment('user-123');
    expect(latest.submission.weightKg).toBe(62);
    expect(latest.result.disclaimer).toBe(MANDATORY_ASSESSMENT_DISCLAIMER);
    expect(prismaMock.assessmentSubmission.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-123' },
      }),
    );
  });

  it('throws NotFoundException when user has no assessments', async () => {
    prismaMock.assessmentSubmission.findFirst.mockResolvedValue(null);

    await expect(service.getLatestAssessment('user-123')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('throws NotFoundException when downloading a report for another user or missing assessment', async () => {
    prismaMock.assessmentSubmission.findFirst.mockResolvedValue(null);

    await expect(
      service.generateAssessmentReportPdf('user-2', 'sub-1', {}),
    ).rejects.toThrow(NotFoundException);
  });

  describe('calculateWellnessScore', () => {
    it('returns a low wellness score when risk is high', () => {
      expect(calculateWellnessScore(75)).toBe(25);
      expect(calculateWellnessScore(60)).toBe(40);
    });

    it('returns a high wellness score when risk is low', () => {
      expect(calculateWellnessScore(15)).toBe(85);
      expect(calculateWellnessScore(0)).toBe(100);
    });
  });
});
