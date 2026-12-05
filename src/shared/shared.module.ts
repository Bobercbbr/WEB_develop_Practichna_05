import { Module } from '@nestjs/common';
import {
  STORE_CONFIG,
  storeConfigProvider,
} from './config/app-config.provider';
import {
  FEE_CALCULATOR,
  feeCalculatorProvider,
} from './providers/fee-calculator.provider';
import { RequestIdService } from './providers/request-id.service';
import { SlugService } from './slug/slug.service';

@Module({
  providers: [
    SlugService,
    RequestIdService,
    storeConfigProvider,
    feeCalculatorProvider,
  ],
  exports: [SlugService, RequestIdService, STORE_CONFIG, FEE_CALCULATOR],
})
export class SharedModule {}
