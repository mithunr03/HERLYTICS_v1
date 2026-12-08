import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateCycleLogDto {
  @IsOptional()
  @IsDateString()
  periodStart?: string;

  @IsOptional()
  @IsDateString()
  periodEnd?: string;

  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(120)
  cycleLength?: number;

  @IsOptional()
  @IsIn(['light', 'moderate', 'heavy'])
  flowIntensity?: 'light' | 'moderate' | 'heavy';

  @IsOptional()
  @IsString()
  @MaxLength(60)
  mood?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  symptoms?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
