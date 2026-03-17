import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class ExportService {
  constructor(private prisma: PrismaService) {}

  async exportToExcel(tenantId: string, module: string, dateFrom: string, dateTo: string): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    const tenantName = tenant?.name ?? tenantId;
    const dateRange = `${dateFrom} - ${dateTo}`;

    if (module === 'crm') {
      await this.addCrmSheets(workbook, tenantId, tenantName, dateRange, dateFrom, dateTo);
    } else if (module === 'inventory') {
      await this.addInventorySheets(workbook, tenantId, tenantName, dateRange);
    } else if (module === 'quotes') {
      await this.addQuotesSheets(workbook, tenantId, tenantName, dateRange, dateFrom, dateTo);
    } else {
      const sheet = workbook.addWorksheet('Reporte');
      sheet.addRow(['Módulo no soportado para exportación']);
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  private styleHeader(sheet: ExcelJS.Worksheet, headers: string[], rowNum = 1) {
    const row = sheet.getRow(rowNum);
    headers.forEach((h, i) => {
      const cell = row.getCell(i + 1);
      cell.value = h;
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    row.height = 20;
    sheet.columns.forEach(col => { col.width = 20; });
  }

  private formatCOP(value: number): string {
    return `$${value.toLocaleString('es-CO')}`;
  }

  private async addCrmSheets(workbook: ExcelJS.Workbook, tenantId: string, tenantName: string, dateRange: string, _dateFrom: string, _dateTo: string) {
    const contacts = await this.prisma.contact.findMany({ where: { tenantId }, include: { company: { select: { name: true } } } });
    const leads = await this.prisma.lead.findMany({ where: { tenantId }, include: { contact: { select: { firstName: true, lastName: true } }, assignedTo: { select: { firstName: true, lastName: true } } } });

    // Contacts sheet
    const contactSheet = workbook.addWorksheet('Contactos');
    contactSheet.addRow([`${tenantName} — Contactos — ${dateRange}`]);
    contactSheet.mergeCells('A1:F1');
    contactSheet.addRow([]);
    const cHeaders = ['Nombre', 'Email', 'Teléfono', 'Empresa', 'Fuente', 'Creado'];
    this.styleHeader(contactSheet, cHeaders, 3);
    for (const c of contacts) {
      contactSheet.addRow([`${c.firstName} ${c.lastName}`, c.email ?? '', c.phone ?? '', c.company?.name ?? '', c.source, c.createdAt.toLocaleDateString('es-CO')]);
    }

    // Leads sheet
    const leadSheet = workbook.addWorksheet('Leads');
    leadSheet.addRow([`${tenantName} — Leads — ${dateRange}`]);
    leadSheet.mergeCells('A1:F1');
    leadSheet.addRow([]);
    this.styleHeader(leadSheet, ['Título', 'Contacto', 'Stage', 'Valor Est.', 'Asignado A', 'Creado'], 3);
    for (const l of leads) {
      leadSheet.addRow([l.title, l.contact ? `${l.contact.firstName} ${l.contact.lastName}` : '', l.stage, l.estimatedValue ? this.formatCOP(Number(l.estimatedValue)) : '', l.assignedTo ? `${l.assignedTo.firstName} ${l.assignedTo.lastName}` : '', l.createdAt.toLocaleDateString('es-CO')]);
    }
  }

  private async addInventorySheets(workbook: ExcelJS.Workbook, tenantId: string, tenantName: string, dateRange: string) {
    const products = await this.prisma.product.findMany({ where: { tenantId }, include: { stockItems: true, category: { select: { name: true } } } });

    const prodSheet = workbook.addWorksheet('Productos');
    prodSheet.addRow([`${tenantName} — Inventario — ${dateRange}`]);
    prodSheet.mergeCells('A1:G1');
    prodSheet.addRow([]);
    this.styleHeader(prodSheet, ['SKU', 'Nombre', 'Categoría', 'Disponible', 'En Renta', 'Total', 'Stock Mínimo'], 3);
    for (const p of products) {
      const available = p.stockItems.filter(i => i.status === 'AVAILABLE').length;
      const rented = p.stockItems.filter(i => i.status === 'RENTED').length;
      prodSheet.addRow([p.sku, p.name, p.category?.name ?? '', available, rented, p.stockItems.length, p.minStock]);
    }
  }

  private async addQuotesSheets(workbook: ExcelJS.Workbook, tenantId: string, tenantName: string, dateRange: string, dateFrom: string, dateTo: string) {
    const quotes = await this.prisma.quote.findMany({ where: { tenantId, createdAt: { gte: new Date(dateFrom), lte: new Date(dateTo) } }, include: { contact: { select: { firstName: true, lastName: true } } } });
    const invoices = await this.prisma.invoice.findMany({ where: { tenantId }, include: { contact: { select: { firstName: true, lastName: true } }, payments: true } });

    const quoteSheet = workbook.addWorksheet('Cotizaciones');
    quoteSheet.addRow([`${tenantName} — Cotizaciones — ${dateRange}`]);
    quoteSheet.mergeCells('A1:G1');
    quoteSheet.addRow([]);
    this.styleHeader(quoteSheet, ['Número', 'Título', 'Cliente', 'Estado', 'Total', 'Creada'], 3);
    for (const q of quotes) {
      quoteSheet.addRow([q.number, q.title, q.contact ? `${q.contact.firstName} ${q.contact.lastName}` : '', q.status, this.formatCOP(Number(q.total)), q.createdAt.toLocaleDateString('es-CO')]);
    }

    const invSheet = workbook.addWorksheet('Facturas');
    invSheet.addRow([`${tenantName} — Facturas`]);
    invSheet.mergeCells('A1:G1');
    invSheet.addRow([]);
    this.styleHeader(invSheet, ['Número', 'Cliente', 'Estado', 'Total', 'Pagado', 'Vencimiento'], 3);
    for (const i of invoices) {
      invSheet.addRow([i.number, i.contact ? `${i.contact.firstName} ${i.contact.lastName}` : '', i.status, this.formatCOP(Number(i.total)), this.formatCOP(Number(i.paidAmount)), i.dueDate.toLocaleDateString('es-CO')]);
    }
  }
}
