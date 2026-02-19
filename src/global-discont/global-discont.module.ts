import { Module } from '@nestjs/common';
import { GlobalDiscontService } from './global-discont.service';
import { GlobalDiscontController } from './global-discont.controller';

@Module({
  controllers: [GlobalDiscontController],
  providers: [GlobalDiscontService],
})
export class GlobalDiscontModule {}
