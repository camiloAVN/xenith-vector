import { Module } from '@nestjs/common';
import { EventsController } from './events/events.controller';
import { EventsService } from './events/events.service';
import { EquipmentController } from './equipment/equipment.controller';
import { EquipmentService } from './equipment/equipment.service';

@Module({
  controllers: [EventsController, EquipmentController],
  providers: [EventsService, EquipmentService],
  exports: [EventsService],
})
export class CalendarModule {}
