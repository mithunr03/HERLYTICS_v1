import { Equals, IsString, MaxLength, MinLength } from 'class-validator';

export class DeleteAccountDto {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;

  @IsString()
  @Equals('DELETE MY ACCOUNT', {
    message: 'confirmation must exactly equal "DELETE MY ACCOUNT".',
  })
  confirmation!: string;
}
