import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { GadgetsService } from '../gadgets/gadgets.service';
import { STORE_CONFIG } from '../shared/config/app-config.provider';
import type { StoreConfig } from '../shared/config/app-config.provider';
import { FEE_CALCULATOR } from '../shared/providers/fee-calculator.provider';
import type { FeeCalculator } from '../shared/providers/fee-calculator.provider';
import { RequestIdService } from '../shared/providers/request-id.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { Order } from './order.entity';

@Injectable()
export class OrdersService implements OnModuleInit {
  private readonly logger = new Logger(OrdersService.name);
  private orders: Order[] = [];

  constructor(
    private readonly gadgetsService: GadgetsService,
    @Inject(STORE_CONFIG) private readonly config: StoreConfig,
    @Inject(FEE_CALCULATOR) private readonly feeCalculator: FeeCalculator,
    private readonly requestIdService: RequestIdService,
  ) {}

  onModuleInit(): void {
    this.logger.log(
      'Сервіс замовлень успішно підключено до білінгу та каталогу.',
    );
  }

  createOrder(dto: CreateOrderDto): Order {
    if (!Number.isInteger(dto.quantity) || dto.quantity <= 0) {
      throw new BadRequestException('Кількість має бути додатним цілим числом');
    }

    const product = this.gadgetsService.findOne(dto.productId);
    const subtotal = product.price * dto.quantity;
    const taxAmount = this.feeCalculator.calculateTax(subtotal);

    const order: Order = {
      orderId: `ord-${randomUUID()}`,
      productId: product.id,
      productTitle: product.title,
      productSlug: product.slug,
      unitPrice: product.price,
      quantity: dto.quantity,
      subtotal,
      taxAmount,
      total: subtotal + taxAmount,
      currency: this.config.defaultCurrency,
      status: 'confirmed',
      customerEmail: dto.customerEmail,
      createdAt: new Date().toISOString(),
    };

    this.orders.push(order);
    this.logger.log(
      `Створено замовлення ${order.orderId} на суму ${order.total} ${order.currency} (екземпляр сервісу ${this.requestIdService.getId()})`,
    );

    return order;
  }

  findAll(): Order[] {
    return [...this.orders];
  }
}
