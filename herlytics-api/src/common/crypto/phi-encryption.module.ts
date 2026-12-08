import { Global, Module } from '@nestjs/common';
import { PhiEncryptionService } from './phi-encryption.service';

@Global()
@Module({
  providers: [PhiEncryptionService],
  exports: [PhiEncryptionService],
})
export class PhiEncryptionModule {}
