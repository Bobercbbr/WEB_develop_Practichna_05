import type { Provider } from '@nestjs/common';
import { STORE_CONFIG } from '../config/app-config.provider';
import type { StoreConfig } from '../config/app-config.provider';

export const FEE_CALCULATOR = 'FEE_CALCULATOR';

export interface FeeCalculator {
  calculateTax(amount: number): number;
}

export const feeCalculatorProvider: Provider = {
  provide: FEE_CALCULATOR,
  useFactory: (config: StoreConfig): FeeCalculator => ({
    calculateTax: (amount: number): number =>
      Number(((amount * config.taxPercent) / 100).toFixed(2)),
  }),
  inject: [STORE_CONFIG],
};
