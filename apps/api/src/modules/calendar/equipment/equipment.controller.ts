import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { EquipmentService } from './equipment.service';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';
import { IsArray, IsString } from 'class-validator';

class AssignEquipmentDto {
  @IsArray()
  @IsString({ each: true })
  stockItemIds!: string[];
}

@RequireModule('calendar')
@UseGuards(ModuleGuard)
@Controller('events/:eventId/equipment')
export class EquipmentController {
  constructor(private readonly svc: EquipmentService) {}

  @Get()
  findByEvent(@Param('eventId') eventId: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findByEvent(eventId, tenantId);
  }

  @Post()
  assign(@Param('eventId') eventId: string, @Body() dto: AssignEquipmentDto, @CurrentTenantId() tenantId: string) {
    return this.svc.assignToEvent(eventId, dto.stockItemIds, tenantId);
  }

  @Post('check-out')
  checkOut(@Param('eventId') eventId: string, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.checkOutForEvent(eventId, tenantId, user.sub);
  }

  @Post('return')
  return(@Param('eventId') eventId: string, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.returnFromEvent(eventId, tenantId, user.sub);
  }

  @Get('missing')
  missing(@Param('eventId') eventId: string, @CurrentTenantId() tenantId: string) {
    return this.svc.getMissingEquipment(eventId, tenantId);
  }
}
