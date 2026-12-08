import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { RequestContextMeta } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { ListRecipesQueryDto } from './dto/list-recipes-query.dto';

@Injectable()
export class NutritionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async listRecipes(userId: string, query: ListRecipesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const where: Prisma.RecipeWhereInput = {};

    if (query.category && query.category !== 'All') {
      where.category = query.category;
    }

    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
        { healthBenefits: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [recipes, total, userFavorites] = await Promise.all([
      this.prisma.recipe.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.recipe.count({ where }),
      this.prisma.recipeFavorite.findMany({
        where: { userId },
        select: { recipeId: true },
      }),
    ]);

    const favSet = new Set(userFavorites.map((f) => f.recipeId));

    return {
      items: recipes.map((r) => ({
        ...r,
        isFavorite: favSet.has(r.id),
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getRecipeById(userId: string, recipeId: string) {
    const [recipe, fav] = await Promise.all([
      this.prisma.recipe.findUnique({ where: { id: recipeId } }),
      this.prisma.recipeFavorite.findUnique({
        where: { userId_recipeId: { userId, recipeId } },
      }),
    ]);

    if (!recipe) {
      throw new NotFoundException('Recipe not found.');
    }

    return {
      ...recipe,
      isFavorite: Boolean(fav),
    };
  }

  async listFavorites(userId: string) {
    const favorites = await this.prisma.recipeFavorite.findMany({
      where: { userId },
      orderBy: { savedAt: 'desc' },
      include: { recipe: true },
    });

    return favorites.map((fav) => ({
      ...fav.recipe,
      isFavorite: true,
      savedAt: fav.savedAt,
    }));
  }

  async addFavorite(
    userId: string,
    recipeId: string,
    meta: RequestContextMeta,
  ) {
    const recipe = await this.prisma.recipe.findUnique({
      where: { id: recipeId },
      select: { id: true },
    });

    if (!recipe) {
      throw new NotFoundException('Recipe not found.');
    }

    await this.prisma.recipeFavorite.upsert({
      where: { userId_recipeId: { userId, recipeId } },
      update: {},
      create: { userId, recipeId },
    });

    await this.auditService.log({
      userId,
      action: 'nutrition.favorite_added',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: { recipeId },
    });

    return { recipeId, isFavorite: true };
  }

  async removeFavorite(
    userId: string,
    recipeId: string,
    meta: RequestContextMeta,
  ) {
    await this.prisma.recipeFavorite.deleteMany({
      where: { userId, recipeId },
    });

    await this.auditService.log({
      userId,
      action: 'nutrition.favorite_removed',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: { recipeId },
    });

    return { recipeId, isFavorite: false };
  }
}
