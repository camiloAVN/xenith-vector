import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class EquipmentService {
  constructor(private prisma: PrismaService) {}

  findByEvent(eventId: string, tenantId: string) {
    return this.prisma.eventEquipment.findMany({
      where: { eventId, tenantId },
      include: { stockItem: { include: { product: true } } },
    });
  }

  async assignToEvent(eventId: string, stockItemIds: string[], tenantId: string) {
    const event = await this.prisma.event.findFirst({ where: { id: eventId, tenantId } });
    if (!event) throw new NotFoundException('Event not found');

    const results = [];
    for (const stockItemId of stockItemIds) {
      const item = await this.prisma.stockItem.findFirst({ where: { id: stockItemId, tenantId } });
      if (!item) continue;
      if (item.status !== 'AVAILABLE' && item.status !== 'RESERVED') continue;

      const existing = await this.prisma.eventEquipment.findFirst({ where: { eventId, stockItemId } });
      if (existing) continue;

      const eq = await this.prisma.eventEquipment.create({
        data: { tenantId, eventId, stockItemId },
        include: { stockItem: { include: { product: true } } },
      });
      await this.prisma.stockItem.update({ where: { id: stockItemId }, data: { status: 'RESERVED' } });
      results.push(eq);
    }
    return results;
  }

  async checkOutForEvent(eventId: string, tenantId: string, userId: string) {
    const equipment = await this.prisma.eventEquipment.findMany({
      where: { eventId, tenantId, checkedOutAt: null },
    });
    const results = [];
    for (const eq of equipment) {
      await this.prisma.stockItem.update({ where: { id: eq.stockItemId }, data: { status: 'RENTED', lastMovementAt: new Date() } });
      await this.prisma.stockMovement.create({
        data: {
          tenantId,
          stockItemId: eq.stockItemId,
          type: 'CHECK_OUT',
          userId,
          eventReference: eventId,
          notes: `Check-out para evento ${eventId}`,
        },
      });
      const updated = await this.prisma.eventEquipment.update({
        where: { id: eq.id },
        data: { checkedOutAt: new Date() },
        include: { stockItem: { include: { product: true } } },
      });
      results.push(updated);
    }
    return results;
  }

  async returnFromEvent(eventId: string, tenantId: string, userId: string) {
    const equipment = await this.prisma.eventEquipment.findMany({
      where: { eventId, tenantId, checkedOutAt: { not: null }, returnedAt: null },
    });
    const results = [];
    for (const eq of equipment) {
      await this.prisma.stockItem.update({ where: { id: eq.stockItemId }, data: { status: 'AVAILABLE', lastMovementAt: new Date() } });
      await this.prisma.stockMovement.create({
        data: {
          tenantId,
          stockItemId: eq.stockItemId,
          type: 'CHECK_IN',
          userId,
          eventReference: eventId,
          notes: `Retorno desde evento ${eventId}`,
        },
      });
      const updated = await this.prisma.eventEquipment.update({
        where: { id: eq.id },
        data: { returnedAt: new Date(), conditionOnReturn: 'GOOD' },
        include: { stockItem: { include: { product: true } } },
      });
      results.push(updated);
    }
    return results;
  }

  async getMissingEquipment(eventId: string, tenantId: string) {
    const event = await this.prisma.event.findFirst({ where: { id: eventId, tenantId } });
    if (!event) throw new NotFoundException('Event not found');
    if (event.endDate > new Date()) return [];
    return this.prisma.eventEquipment.findMany({
      where: { eventId, tenantId, checkedOutAt: { not: null }, returnedAt: null },
      include: { stockItem: { include: { product: true } } },
    });
  }
}
