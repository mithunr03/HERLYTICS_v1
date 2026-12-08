import { NotFoundException } from '@nestjs/common';
import { NutritionService } from './nutrition.service';

describe('NutritionService', () => {
  let service: NutritionService;
  let prismaMock: any;
  let auditMock: any;

  beforeEach(() => {
    prismaMock = {
      recipe: {
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
      },
      recipeFavorite: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        upsert: jest.fn(),
        deleteMany: jest.fn(),
      },
    };
    auditMock = {
      log: jest.fn().mockResolvedValue(undefined),
    };
    service = new NutritionService(prismaMock, auditMock);
  });

  it('returns paginated recipes with user-scoped isFavorite flag', async () => {
    prismaMock.recipe.findMany.mockResolvedValue([
      { id: 'rec-1', title: 'Buddha Bowl', category: 'PCOS Friendly' },
      { id: 'rec-2', title: 'Golden Smoothie', category: 'Hormone Balance' },
    ]);
    prismaMock.recipe.count.mockResolvedValue(2);
    prismaMock.recipeFavorite.findMany.mockResolvedValue([
      { recipeId: 'rec-1' },
    ]);

    const res = await service.listRecipes('user-1', { page: 1, limit: 12 });

    expect(res.total).toBe(2);
    expect(res.items[0].isFavorite).toBe(true);
    expect(res.items[1].isFavorite).toBe(false);
    expect(prismaMock.recipeFavorite.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      select: { recipeId: true },
    });
  });

  it('throws NotFoundException when favoriting a non-existent recipe', async () => {
    prismaMock.recipe.findUnique.mockResolvedValue(null);

    await expect(
      service.addFavorite('user-1', 'missing-rec', {}),
    ).rejects.toThrow(NotFoundException);
  });

  it('scopes favorite removal strictly to the authenticated user', async () => {
    await service.removeFavorite('user-1', 'rec-1', {});

    expect(prismaMock.recipeFavorite.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', recipeId: 'rec-1' },
    });
  });
});
