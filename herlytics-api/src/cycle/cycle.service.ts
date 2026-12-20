import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { RequestContextMeta } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCycleLogDto } from './dto/create-cycle-log.dto';
import { UpdateCycleLogDto } from './dto/update-cycle-log.dto';

export interface CyclePredictionsResponse {
  averageCycleLength: number;
  averagePeriodDuration: number;
  activePeriodDuration: number;
  periodDurationSource: 'logged' | 'history_average' | 'baseline_estimate';
  cycleVariabilityDays: number;
  confidence: 'history_based' | 'baseline_estimate';
  loggedCyclesCount: number;
  lastPeriodStart: string | null;
  lastPeriodEnd: string | null;
  predictedNextPeriodStart: string | null;
  predictedOvulationDate: string | null;
  fertileWindowStart: string | null;
  fertileWindowEnd: string | null;
  ovulationDayInCycle: number;
  currentCycleDay: number | null;
  currentPhase: 'menstrual' | 'follicular' | 'ovulatory' | 'luteal' | null;
  algorithmNote: string;
  disclaimer: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class CycleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private parseUtcDate(input: string): Date {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(input.trim());
    if (match) {
      return new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00.000Z`);
    }
    const parsed = new Date(input);
    return new Date(
      Date.UTC(
        parsed.getUTCFullYear(),
        parsed.getUTCMonth(),
        parsed.getUTCDate(),
      ),
    );
  }

  private diffDays(earlier: Date, later: Date): number {
    const utcEarlier = Date.UTC(
      earlier.getUTCFullYear(),
      earlier.getUTCMonth(),
      earlier.getUTCDate(),
    );
    const utcLater = Date.UTC(
      later.getUTCFullYear(),
      later.getUTCMonth(),
      later.getUTCDate(),
    );
    return Math.round((utcLater - utcEarlier) / MS_PER_DAY);
  }

  private addDays(date: Date, days: number): Date {
    return new Date(date.getTime() + days * MS_PER_DAY);
  }

  async listLogs(userId: string) {
    return this.prisma.cycleLog.findMany({
      where: { userId },
      orderBy: { periodStart: 'desc' },
    });
  }

  async createLog(
    userId: string,
    dto: CreateCycleLogDto,
    meta: RequestContextMeta,
  ) {
    const periodStart = this.parseUtcDate(dto.periodStart);
    const periodEnd = dto.periodEnd ? this.parseUtcDate(dto.periodEnd) : null;

    if (periodEnd && periodEnd < periodStart) {
      throw new BadRequestException(
        'periodEnd cannot be earlier than periodStart.',
      );
    }

    const dayEnd = this.addDays(periodStart, 1);
    const duplicate = await this.prisma.cycleLog.findFirst({
      where: {
        userId,
        periodStart: {
          gte: periodStart,
          lt: dayEnd,
        },
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new BadRequestException(
        'A period log already exists for this start date. Please edit the existing log instead.',
      );
    }

    let computedCycleLength = dto.cycleLength ?? null;
    if (computedCycleLength === null) {
      const previous = await this.prisma.cycleLog.findFirst({
        where: {
          userId,
          periodStart: { lt: periodStart },
        },
        orderBy: { periodStart: 'desc' },
      });

      if (previous) {
        const diff = this.diffDays(previous.periodStart, periodStart);
        if (diff >= 15 && diff <= 120) {
          computedCycleLength = diff;
        }
      }
    }

    const created = await this.prisma.cycleLog.create({
      data: {
        userId,
        periodStart,
        periodEnd,
        cycleLength: computedCycleLength,
        flowIntensity: dto.flowIntensity ?? null,
        mood: dto.mood?.trim() ?? null,
        symptoms: dto.symptoms ?? [],
        notes: dto.notes?.trim() ?? null,
      },
    });

    await this.auditService.log({
      userId,
      action: 'cycle.created',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: { cycleLogId: created.id },
    });

    return created;
  }

  async updateLog(
    userId: string,
    id: string,
    dto: UpdateCycleLogDto,
    meta: RequestContextMeta,
  ) {
    const existing = await this.prisma.cycleLog.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new NotFoundException('Cycle log not found.');
    }

    const nextStart = dto.periodStart
      ? this.parseUtcDate(dto.periodStart)
      : existing.periodStart;
    const nextEnd =
      dto.periodEnd !== undefined
        ? dto.periodEnd
          ? this.parseUtcDate(dto.periodEnd)
          : null
        : existing.periodEnd;

    if (nextEnd && nextEnd < nextStart) {
      throw new BadRequestException(
        'periodEnd cannot be earlier than periodStart.',
      );
    }

    if (dto.periodStart !== undefined) {
      const dayEnd = this.addDays(nextStart, 1);
      const duplicate = await this.prisma.cycleLog.findFirst({
        where: {
          userId,
          id: { not: existing.id },
          periodStart: {
            gte: nextStart,
            lt: dayEnd,
          },
        },
        select: { id: true },
      });

      if (duplicate) {
        throw new BadRequestException(
          'Another period log already exists for this start date.',
        );
      }
    }

    const updated = await this.prisma.cycleLog.update({
      where: { id: existing.id },
      data: {
        ...(dto.periodStart !== undefined ? { periodStart: nextStart } : {}),
        ...(dto.periodEnd !== undefined ? { periodEnd: nextEnd } : {}),
        ...(dto.cycleLength !== undefined
          ? { cycleLength: dto.cycleLength }
          : {}),
        ...(dto.flowIntensity !== undefined
          ? { flowIntensity: dto.flowIntensity }
          : {}),
        ...(dto.mood !== undefined ? { mood: dto.mood.trim() } : {}),
        ...(dto.symptoms !== undefined ? { symptoms: dto.symptoms } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes.trim() } : {}),
      },
    });

    await this.auditService.log({
      userId,
      action: 'cycle.updated',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: { cycleLogId: updated.id },
    });

    return updated;
  }

  async deleteLog(
    userId: string,
    id: string,
    meta: RequestContextMeta,
  ): Promise<{ deleted: true; id: string }> {
    const existing = await this.prisma.cycleLog.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Cycle log not found.');
    }

    await this.prisma.cycleLog.delete({
      where: { id: existing.id },
    });

    await this.auditService.log({
      userId,
      action: 'cycle.deleted',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: { cycleLogId: existing.id },
    });

    return { deleted: true, id: existing.id };
  }

  async getPredictions(userId: string): Promise<CyclePredictionsResponse> {
    const [logs, profile] = await Promise.all([
      this.prisma.cycleLog.findMany({
        where: { userId },
        orderBy: { periodStart: 'desc' },
        take: 12,
      }),
      this.prisma.userProfile.findUnique({
        where: { userId },
        select: { cycleLength: true, periodDuration: true },
      }),
    ]);

    const baselineLength = profile?.cycleLength ?? 29;
    const baselinePeriodDuration = profile?.periodDuration ?? 5;
    const intervals: number[] = [];
    const periodDurations: number[] = [];

    for (const log of logs) {
      if (log.periodEnd) {
        const dur = this.diffDays(log.periodStart, log.periodEnd) + 1;
        if (dur >= 1 && dur <= 15) {
          periodDurations.push(dur);
        }
      }
    }

    const averagePeriodDuration =
      periodDurations.length > 0
        ? Math.min(
            15,
            Math.max(
              1,
              Math.round(
                periodDurations.reduce((acc, v) => acc + v, 0) /
                  periodDurations.length,
              ),
            ),
          )
        : baselinePeriodDuration;

    // Compute intervals between consecutive logged periodStart dates
    for (let i = 0; i < logs.length - 1; i++) {
      const diff = this.diffDays(logs[i + 1].periodStart, logs[i].periodStart);
      if (diff >= 15 && diff <= 120) {
        intervals.push(diff);
      }
    }

    // Fall back to explicit cycleLength values if fewer than 2 date intervals
    if (intervals.length < 2) {
      for (const log of logs) {
        if (
          log.cycleLength &&
          log.cycleLength >= 15 &&
          log.cycleLength <= 120
        ) {
          intervals.push(log.cycleLength);
        }
      }
    }

    let averageCycleLength = baselineLength;
    let cycleVariabilityDays = 0;
    let confidence: 'history_based' | 'baseline_estimate' = 'baseline_estimate';

    if (intervals.length >= 2) {
      const sum = intervals.reduce((acc, v) => acc + v, 0);
      averageCycleLength = Math.min(
        90,
        Math.max(21, Math.round(sum / intervals.length)),
      );
      cycleVariabilityDays = Math.max(...intervals) - Math.min(...intervals);
      confidence = 'history_based';
    } else if (intervals.length === 1) {
      averageCycleLength = Math.min(90, Math.max(21, intervals[0]));
    }

    let activePeriodDuration = averagePeriodDuration;
    let periodDurationSource:
      | 'logged'
      | 'history_average'
      | 'baseline_estimate' =
      periodDurations.length > 0 ? 'history_average' : 'baseline_estimate';

    if (logs.length > 0 && logs[0].periodEnd) {
      const latestDur =
        this.diffDays(logs[0].periodStart, logs[0].periodEnd) + 1;
      if (latestDur >= 1 && latestDur <= 15) {
        activePeriodDuration = latestDur;
        periodDurationSource = 'logged';
      }
    }

    // Standard 14-day luteal phase estimate, kept safely after flow
    const ovulationDayInCycle = Math.max(
      activePeriodDuration + 2,
      averageCycleLength - 14,
    );

    if (logs.length === 0) {
      return {
        averageCycleLength,
        averagePeriodDuration,
        activePeriodDuration,
        periodDurationSource,
        cycleVariabilityDays: 0,
        confidence: 'baseline_estimate',
        loggedCyclesCount: 0,
        lastPeriodStart: null,
        lastPeriodEnd: null,
        predictedNextPeriodStart: null,
        predictedOvulationDate: null,
        fertileWindowStart: null,
        fertileWindowEnd: null,
        ovulationDayInCycle,
        currentCycleDay: null,
        currentPhase: null,
        algorithmNote:
          'Using your profile baseline cycle length until at least 2 period start dates are logged.',
        disclaimer:
          'Cycle predictions are educational estimates based on logged history and a 14-day luteal phase model. Irregular cycles or PCOS can shift ovulation timing.',
      };
    }

    const lastStart = logs[0].periodStart;
    const nextPeriodStart = this.addDays(lastStart, averageCycleLength);
    const ovulationDate = this.addDays(lastStart, ovulationDayInCycle - 1);
    const fertileStart = this.addDays(ovulationDate, -4);
    const fertileEnd = this.addDays(ovulationDate, 1);

    const rawDay = this.diffDays(lastStart, new Date()) + 1;
    const currentCycleDay = rawDay >= 1 ? rawDay : null;

    let currentPhase: 'menstrual' | 'follicular' | 'ovulatory' | 'luteal' | null =
      null;
    if (currentCycleDay !== null) {
      if (currentCycleDay <= activePeriodDuration) {
        currentPhase = 'menstrual';
      } else if (currentCycleDay < ovulationDayInCycle - 4) {
        currentPhase = 'follicular';
      } else if (currentCycleDay <= ovulationDayInCycle + 1) {
        currentPhase = 'ovulatory';
      } else {
        currentPhase = 'luteal';
      }
    }

    return {
      averageCycleLength,
      averagePeriodDuration,
      activePeriodDuration,
      periodDurationSource,
      cycleVariabilityDays,
      confidence,
      loggedCyclesCount: logs.length,
      lastPeriodStart: lastStart.toISOString(),
      lastPeriodEnd: logs[0].periodEnd ? logs[0].periodEnd.toISOString() : null,
      predictedNextPeriodStart: nextPeriodStart.toISOString(),
      predictedOvulationDate: ovulationDate.toISOString(),
      fertileWindowStart: fertileStart.toISOString(),
      fertileWindowEnd: fertileEnd.toISOString(),
      ovulationDayInCycle,
      currentCycleDay,
      currentPhase,
      algorithmNote:
        confidence === 'history_based'
          ? `Calculated from the mean of ${intervals.length} logged cycle intervals (clamped 21–90 days) with a 14-day luteal phase estimate.`
          : 'Estimated from your most recent log or profile baseline. Log at least 2 cycles for history-based averaging.',
      disclaimer:
        'Cycle predictions are educational estimates based on logged history and a 14-day luteal phase model. Irregular cycles or PCOS can shift ovulation timing.',
    };
  }
}
