import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { RequestIdService } from '../shared/providers/request-id.service';
import { CreateGadgetDto, UpdateGadgetDto } from './dto';
import type { Gadget } from './gadget.entity';
import { GadgetsService } from './gadgets.service';

@Controller('gadgets')
export class GadgetsController {
  private readonly logger = new Logger(GadgetsController.name);

  constructor(
    private readonly gadgetsService: GadgetsService,
    private readonly requestIdService: RequestIdService,
  ) {}

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ): Gadget[] {
    this.logger.log(
      `GET /gadgets (екземпляр контролера ${this.requestIdService.getId()})`,
    );

    return this.gadgetsService.findAll(search, limit);
  }

  @Get('scope-info')
  getScopeInfo() {
    return {
      scope: 'TRANSIENT',
      controllerInstanceId: this.requestIdService.getId(),
      serviceInstanceId: this.gadgetsService.getInstanceId(),
      note: 'Кожне місце ін’єкції RequestIdService отримує власний екземпляр.',
    };
  }

  @Get(':id')
  findOne(@Param('id') id: string): Gadget {
    return this.gadgetsService.findOne(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createDto: CreateGadgetDto): Gadget {
    return this.gadgetsService.create(createDto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDto: UpdateGadgetDto): Gadget {
    return this.gadgetsService.update(id, updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): void {
    this.gadgetsService.remove(id);
  }
}
