import { IsString, MaxLength, MinLength } from 'class-validator';

export class ConfirmAvatarDto {
  @IsString()
  @MinLength(10)
  @MaxLength(255)
  objectKey!: string;
}
