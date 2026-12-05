import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { RequestIdService } from '../shared/providers/request-id.service';
import { SlugService } from '../shared/slug/slug.service';
import { CreateGadgetDto, UpdateGadgetDto } from './dto';
import { Gadget } from './gadget.entity';

@Injectable()
export class GadgetsService implements OnModuleInit {
  private readonly logger = new Logger(GadgetsService.name);
  private items: Gadget[] = [];

  constructor(
    private readonly slugService: SlugService,
    private readonly requestIdService: RequestIdService,
  ) {}

  onModuleInit(): void {
    this.seed('Ноутбук Pro 16', 45000, 24, 'M3 Max', 36);
    this.seed('Смартфон Galaxy S24', 28900, 12, 'Snapdragon 8 Gen 3', 12);

    this.logger.log(
      'Ініціалізація модуля завершена. Завантажено початкові тестові дані.',
    );
  }

  findAll(search?: string, limit?: string): Gadget[] {
    let result = [...this.items];

    if (search) {
      const query = search.toLowerCase();
      result = result.filter((item) =>
        item.title.toLowerCase().includes(query),
      );
    }

    if (limit !== undefined) {
      const parsedLimit = Number(limit);

      if (Number.isInteger(parsedLimit) && parsedLimit > 0) {
        result = result.slice(0, parsedLimit);
      }
    }

    return result;
  }

  findOne(id: string): Gadget {
    const item = this.items.find((gadget) => gadget.id === id);

    if (!item) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }

    return item;
  }

  create(dto: CreateGadgetDto): Gadget {
    const item: Gadget = {
      id: randomUUID(),
      title: dto.title,
      slug: this.slugService.generateSlug(dto.title),
      price: dto.price,
      warrantyMonths: dto.warrantyMonths,
      cpu: dto.cpu,
      ramGb: dto.ramGb,
    };

    this.items.push(item);
    this.logger.log(
      `Створено товар ${item.slug} (екземпляр сервісу ${this.requestIdService.getId()})`,
    );

    return item;
  }

  update(id: string, dto: UpdateGadgetDto): Gadget {
    const item = this.findOne(id);

    const updated: Gadget = {
      ...item,
      ...(dto.title !== undefined && { title: dto.title }),
      ...(dto.price !== undefined && { price: dto.price }),
      ...(dto.warrantyMonths !== undefined && {
        warrantyMonths: dto.warrantyMonths,
      }),
      ...(dto.cpu !== undefined && { cpu: dto.cpu }),
      ...(dto.ramGb !== undefined && { ramGb: dto.ramGb }),
    };

    if (dto.title !== undefined) {
      updated.slug = this.slugService.generateSlug(dto.title);
    }

    this.items = this.items.map((gadget) =>
      gadget.id === id ? updated : gadget,
    );

    return updated;
  }

  remove(id: string): void {
    const item = this.findOne(id);
    this.items = this.items.filter((gadget) => gadget.id !== item.id);
  }

  getInstanceId(): string {
    return this.requestIdService.getId();
  }

  private seed(
    title: string,
    price: number,
    warrantyMonths: number,
    cpu: string,
    ramGb: number,
  ): void {
    this.items.push({
      id: `gadget-${this.items.length + 1}`,
      title,
      slug: this.slugService.generateSlug(title),
      price,
      warrantyMonths,
      cpu,
      ramGb,
    });
  }
}
