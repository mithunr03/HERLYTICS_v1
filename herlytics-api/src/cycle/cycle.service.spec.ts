import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CycleService } from './cycle.service';

describe('CycleService', () => {
  let service: CycleService;
  let prismaMock: any;
  let auditMock: any;

  beforeEach(() => {
    prismaMock = {
      cycleLog: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      userProfile: {
        findUnique: jest.fn(),
      },
    };
    auditMock = {
      log: jest.fn().mockResolvedValue(undefined),
    };
    service = new CycleService(prismaMock, auditMock);
  });

  it('scopes listLogs strictly to the authenticated user', async () => {
    prismaMock.cycleLog.findMany.mockResolvedValue([]);
    await service.listLogs('user-1');

    expect(prismaMock.cycleLog.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      orderBy: { periodStart: 'desc' },
    });
  });

  it('rejects periodEnd earlier than periodStart', async () => {
    await expect(
      service.createLog(
        'user-1',
        { periodStart: '2026-11-10', periodEnd: '2026-11-05' },
        {},
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when updating or deleting another user record', async () => {
    prismaMock.cycleLog.findFirst.mockResolvedValue(null);

    await expect(
      service.updateLog('user-2', 'log-owned-by-user-1', { mood: 'Calm' }, {}),
    ).rejects.toThrow(NotFoundException);

    await expect(
      service.deleteLog('user-2', 'log-owned-by-user-1', {}),
    ).rejects.toThrow(NotFoundException);
  });

  it('computes history-based cycle predictions from logged period starts', async () => {
    prismaMock.cycleLog.findMany.mockResolvedValue([
      { id: '3', periodStart: new Date('2026-11-29T00:00:00Z'), cycleLength: 30 },
      { id: '2', periodStart: new Date('2026-10-30T00:00:00Z'), cycleLength: 28 },
      { id: '1', periodStart: new Date('2026-10-02T00:00:00Z'), cycleLength: null },
    ]);
    prismaMock.userProfile.findUnique.mockResolvedValue({ cycleLength: 29 });

    const predictions = await service.getPredictions('user-1');
    // Intervals: Nov 29 - Oct 30 = 30 days, Oct 30 - Oct 2 = 28 days -> mean = 29 days
    expect(predictions.confidence).toBe('history_based');
    expect(predictions.averageCycleLength).toBe(29);
    expect(predictions.cycleVariabilityDays).toBe(2);
    expect(predictions.ovulationDayInCycle).toBe(15); // 29 - 14
    expect(predictions.predictedNextPeriodStart).toBe('2026-12-28T00:00:00.000Z');
  });

  it('falls back to profile baseline when no cycles are logged', async () => {
    prismaMock.cycleLog.findMany.mockResolvedValue([]);
    prismaMock.userProfile.findUnique.mockResolvedValue({
      cycleLength: 31,
      periodDuration: 4,
    });

    const predictions = await service.getPredictions('user-1');
    expect(predictions.confidence).toBe('baseline_estimate');
    expect(predictions.averageCycleLength).toBe(31);
    expect(predictions.averagePeriodDuration).toBe(4);
    expect(predictions.periodDurationSource).toBe('baseline_estimate');
    expect(predictions.loggedCyclesCount).toBe(0);
    expect(predictions.predictedNextPeriodStart).toBeNull();
  });

  it('prevents duplicate period logs on the same periodStart date', async () => {
    prismaMock.cycleLog.findFirst.mockResolvedValue({ id: 'existing-log' });

    await expect(
      service.createLog(
        'user-1',
        { periodStart: '2026-12-20', flowIntensity: 'moderate' },
        {},
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('uses logged periodEnd to compute activePeriodDuration instead of hardcoding 5 days', async () => {
    prismaMock.cycleLog.findMany.mockResolvedValue([
      {
        id: '1',
        periodStart: new Date('2026-12-20T00:00:00.000Z'),
        periodEnd: new Date('2026-12-26T00:00:00.000Z'),
        cycleLength: null,
      },
    ]);
    prismaMock.userProfile.findUnique.mockResolvedValue({
      cycleLength: 29,
      periodDuration: 5,
    });

    const predictions = await service.getPredictions('user-1');
    expect(predictions.activePeriodDuration).toBe(7);
    expect(predictions.periodDurationSource).toBe('logged');
  });
});
