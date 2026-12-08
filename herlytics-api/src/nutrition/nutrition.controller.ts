import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { RequestContextMeta } from '../auth/auth.service';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { ListRecipesQueryDto } from './dto/list-recipes-query.dto';
import { NutritionService } from './nutrition.service';

@Controller('nutrition')
export class NutritionController {
  constructor(private readonly nutritionService: NutritionService) {}

  private extractMeta(req: Request): RequestContextMeta {
    return {
      ipAddress: req.ip ?? req.socket?.remoteAddress ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    };
  }

  @Get('recipes')
  async listRecipes(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListRecipesQueryDto,
  ) {
    return this.nutritionService.listRecipes(user.userId, query);
  }

  @Get('recipes/:id')
  async getRecipe(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.nutritionService.getRecipeById(user.userId, id);
  }

  @Get('favorites')
  async listFavorites(@CurrentUser() user: AuthenticatedUser) {
    return this.nutritionService.listFavorites(user.userId);
  }

  @Post('favorites/:recipeId')
  async addFavorite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('recipeId') recipeId: string,
    @Req() req: Request,
  ) {
    return this.nutritionService.addFavorite(
      user.userId,
      recipeId,
      this.extractMeta(req),
    );
  }

  @Delete('favorites/:recipeId')
  async removeFavorite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('recipeId') recipeId: string,
    @Req() req: Request,
  ) {
    return this.nutritionService.removeFavorite(
      user.userId,
      recipeId,
      this.extractMeta(req),
    );
  }
}
