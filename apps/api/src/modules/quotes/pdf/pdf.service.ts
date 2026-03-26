import { Injectable } from '@nestjs/common';
import * as PDFDocument from 'pdfkit';

export interface PdfTemplateConfig {
  logoBase64?: string | null;
  primaryColor?: string | null;
  companyName?: string | null;
  tagline?: string | null;
}

function formatCOP(amount: number): string {
  return `$${Math.round(amount).toLocaleString('es-CO')}`;
}

function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
}

const BASE_COLORS = {
  dark: '#1E293B',
  gray: '#64748B',
  light: '#F1F5F9',
  border: '#E2E8F0',
  white: '#FFFFFF',
  green: '#059669',
};

@Injectable()
export class PdfService {
  private createDoc(): PDFKit.PDFDocument {
    const Doc = (PDFDocument as any).default ?? PDFDocument;
    return new Doc({ size: 'LETTER', margin: 50, bufferPages: true });
  }

  private getColors(template?: PdfTemplateConfig) {
    return { ...BASE_COLORS, primary: template?.primaryColor ?? '#4F46E5' };
  }

  private drawHeader(
    doc: PDFKit.PDFDocument,
    tenantName: string,
    docType: string,
    number: string,
    template?: PdfTemplateConfig,
  ): number {
    const COLORS = this.getColors(template);
    const pageWidth = 612;
    doc.rect(0, 0, pageWidth, 90).fill(COLORS.primary);

    // Logo or company name
    if (template?.logoBase64) {
      try {
        const base64Data = template.logoBase64.replace(/^data:image\/[a-z+]+;base64,/, '');
        const logoBuffer = Buffer.from(base64Data, 'base64');
        doc.image(logoBuffer, 50, 12, { fit: [220, 66] });
      } catch {
        // fallback to text if image fails
        doc.fontSize(22).fillColor(COLORS.white).font('Helvetica-Bold').text(tenantName, 50, 28, { width: 300 });
        doc.fontSize(10).fillColor('rgba(255,255,255,0.8)').font('Helvetica').text(template?.tagline ?? 'Sistema de Gestión', 50, 52);
      }
    } else {
      doc.fontSize(22).fillColor(COLORS.white).font('Helvetica-Bold').text(template?.companyName ?? tenantName, 50, 28, { width: 300 });
      doc.fontSize(10).fillColor('rgba(255,255,255,0.8)').font('Helvetica').text(template?.tagline ?? 'Sistema de Gestión', 50, 52);
    }

    // Doc type + number (right)
    doc.fontSize(20).fillColor(COLORS.white).font('Helvetica-Bold').text(docType, 350, 20, { width: 212, align: 'right' });
    doc.fontSize(14).fillColor('rgba(255,255,255,0.9)').font('Helvetica').text(number, 350, 44, { width: 212, align: 'right' });
    doc.fillColor(COLORS.dark);
    return 110;
  }

  private drawInfoBox(doc: PDFKit.PDFDocument, y: number, left: { title: string; lines: string[] }, right: { title: string; lines: string[] }, template?: PdfTemplateConfig): number {
    const COLORS = this.getColors(template);
    const boxH = Math.max(left.lines.length, right.lines.length) * 16 + 36;
    doc.rect(50, y, 240, boxH).fill(COLORS.light);
    doc.fontSize(9).fillColor(COLORS.gray).font('Helvetica-Bold').text(left.title, 62, y + 10);
    left.lines.forEach((line, i) => {
      doc.fontSize(9).fillColor(COLORS.dark).font('Helvetica').text(line, 62, y + 24 + i * 15, { width: 218 });
    });
    doc.rect(310, y, 252, boxH).fill(COLORS.light);
    doc.fontSize(9).fillColor(COLORS.gray).font('Helvetica-Bold').text(right.title, 322, y + 10);
    right.lines.forEach((line, i) => {
      doc.fontSize(9).fillColor(COLORS.dark).font('Helvetica').text(line, 322, y + 24 + i * 15, { width: 228 });
    });
    doc.fillColor(COLORS.dark);
    return y + boxH + 20;
  }

  private drawTableHeader(doc: PDFKit.PDFDocument, y: number, template?: PdfTemplateConfig): number {
    const COLORS = this.getColors(template);
    doc.rect(50, y, 512, 24).fill(COLORS.primary);
    doc.fillColor(COLORS.white).fontSize(8).font('Helvetica-Bold');
    doc.text('#', 56, y + 8, { width: 20 });
    doc.text('Descripción', 80, y + 8, { width: 200 });
    doc.text('Tipo', 284, y + 8, { width: 60 });
    doc.text('Cant', 348, y + 8, { width: 30, align: 'right' });
    doc.text('Días', 382, y + 8, { width: 30, align: 'right' });
    doc.text('Precio Unit.', 416, y + 8, { width: 70, align: 'right' });
    doc.text('Total', 490, y + 8, { width: 68, align: 'right' });
    doc.fillColor(COLORS.dark);
    return y + 24;
  }

  private drawTableRow(doc: PDFKit.PDFDocument, y: number, idx: number, item: any, template?: PdfTemplateConfig): number {
    const COLORS = this.getColors(template);
    const bg = idx % 2 === 0 ? COLORS.white : COLORS.light;
    const typeLabels: Record<string, string> = { RENTAL: 'Renta', SERVICE: 'Servicio', SALE: 'Venta' };
    const rowH = 20;
    doc.rect(50, y, 512, rowH).fill(bg);
    doc.fillColor(COLORS.gray).fontSize(8).font('Helvetica').text(String(idx + 1), 56, y + 6, { width: 20 });
    doc.fillColor(COLORS.dark).text(item.description, 80, y + 6, { width: 200 });
    doc.fillColor(COLORS.gray).text(typeLabels[item.type] ?? item.type, 284, y + 6, { width: 60 });
    doc.text(String(item.quantity), 348, y + 6, { width: 30, align: 'right' });
    doc.text(item.days ? String(item.days) : '—', 382, y + 6, { width: 30, align: 'right' });
    doc.text(formatCOP(Number(item.unitPrice)), 416, y + 6, { width: 70, align: 'right' });
    doc.fillColor(COLORS.dark).font('Helvetica-Bold').text(formatCOP(Number(item.total)), 490, y + 6, { width: 68, align: 'right' });
    doc.fillColor(COLORS.dark).font('Helvetica');
    return y + rowH;
  }

  private drawTotals(doc: PDFKit.PDFDocument, y: number, subtotal: number, discountAmount: number, taxPercent: number, taxAmount: number, total: number, template?: PdfTemplateConfig): number {
    const COLORS = this.getColors(template);
    y += 10;
    const draw = (label: string, value: string, bold = false) => {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 10 : 9);
      doc.fillColor(COLORS.gray).text(label, 350, y, { width: 140, align: 'right' });
      doc.fillColor(COLORS.dark).text(value, 494, y, { width: 68, align: 'right' });
      y += bold ? 18 : 15;
    };
    draw('Subtotal:', formatCOP(subtotal));
    if (discountAmount > 0) draw('Descuento:', `- ${formatCOP(discountAmount)}`);
    draw(`IVA (${taxPercent}%):`, formatCOP(taxAmount));
    doc.moveTo(350, y - 4).lineTo(562, y - 4).strokeColor(COLORS.border).lineWidth(1).stroke();
    y += 4;
    doc.rect(350, y, 212, 32).fill(COLORS.primary);
    doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(12);
    doc.text('TOTAL:', 358, y + 9, { width: 100 });
    doc.text(formatCOP(total), 400, y + 9, { width: 154, align: 'right' });
    return y + 50;
  }

  async generateQuotePdf(quote: any, template?: PdfTemplateConfig): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = this.createDoc();
      const COLORS = this.getColors(template);
      const buffers: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      const tenantName = quote.tenant?.name ?? 'Xenith Vector';
      let y = this.drawHeader(doc, tenantName, 'COTIZACIÓN', quote.number, template);

      const contactName = quote.contact ? `${quote.contact.firstName} ${quote.contact.lastName}` : '—';
      const companyName = quote.contact?.company?.name ?? '';
      const clientLines = [contactName, ...(companyName ? [companyName] : []), quote.contact?.email ?? '', quote.contact?.phone ?? ''].filter(Boolean);
      const detailLines = [
        `Fecha: ${formatDate(quote.createdAt)}`,
        ...(quote.eventDate ? [`Evento: ${formatDate(quote.eventDate)}`] : []),
        ...(quote.eventLocation ? [`Lugar: ${quote.eventLocation}`] : []),
        ...(quote.validUntil ? [`Válida hasta: ${formatDate(quote.validUntil)}`] : []),
      ];
      y = this.drawInfoBox(doc, y, { title: 'CLIENTE', lines: clientLines }, { title: 'DETALLES', lines: detailLines }, template);

      doc.fontSize(13).fillColor(COLORS.dark).font('Helvetica-Bold').text(quote.title, 50, y, { width: 512 });
      y += 24;

      y = this.drawTableHeader(doc, y, template);
      (quote.items ?? []).forEach((item: any, i: number) => {
        if (y > 680) { doc.addPage(); y = 50; y = this.drawTableHeader(doc, y, template); }
        y = this.drawTableRow(doc, y, i, item, template);
      });

      y = this.drawTotals(doc, y, Number(quote.subtotal), Number(quote.discountAmount), Number(quote.taxPercent), Number(quote.taxAmount), Number(quote.total), template);

      if (quote.notes) {
        y += 10;
        doc.fontSize(9).fillColor(COLORS.gray).font('Helvetica-Bold').text('NOTAS:', 50, y);
        doc.fillColor(COLORS.dark).font('Helvetica').fontSize(9).text(quote.notes, 50, y + 14, { width: 512 });
      }

      const pageCount = (doc as any).bufferedPageRange().count;
      for (let i = 0; i < pageCount; i++) {
        doc.switchToPage(i);
        doc.fontSize(8).fillColor(COLORS.gray).text(
          `Cotización ${quote.number} · Página ${i + 1} de ${pageCount}`,
          50, 740, { align: 'center', width: 512 },
        );
      }

      doc.end();
    });
  }

  async generateInvoicePdf(invoice: any, template?: PdfTemplateConfig): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = this.createDoc();
      const COLORS = this.getColors(template);
      const buffers: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      const tenantName = invoice.tenant?.name ?? 'Xenith Vector';
      let y = this.drawHeader(doc, tenantName, 'FACTURA', invoice.number, template);

      const statusLabels: Record<string, string> = { DRAFT: 'Borrador', SENT: 'Enviada', PAID: 'Pagada', PARTIALLY_PAID: 'Parcialmente Pagada', OVERDUE: 'Vencida', CANCELLED: 'Cancelada' };
      const contactName = invoice.contact ? `${invoice.contact.firstName} ${invoice.contact.lastName}` : '—';
      const companyName = invoice.contact?.company?.name ?? '';
      const clientLines = [contactName, ...(companyName ? [companyName] : []), invoice.contact?.email ?? ''].filter(Boolean);
      const detailLines = [
        `Fecha emisión: ${formatDate(invoice.issueDate)}`,
        `Fecha vencimiento: ${formatDate(invoice.dueDate)}`,
        `Estado: ${statusLabels[invoice.status] ?? invoice.status}`,
        ...(invoice.quote ? [`Cotización: ${invoice.quote.number}`] : []),
      ];
      y = this.drawInfoBox(doc, y, { title: 'CLIENTE', lines: clientLines }, { title: 'DETALLES', lines: detailLines }, template);

      y = this.drawTableHeader(doc, y, template);
      (invoice.items ?? []).forEach((item: any, i: number) => {
        if (y > 680) { doc.addPage(); y = 50; y = this.drawTableHeader(doc, y, template); }
        y = this.drawTableRow(doc, y, i, { ...item, type: 'SERVICE', days: null }, template);
      });

      y = this.drawTotals(doc, y, Number(invoice.subtotal), Number(invoice.discountAmount), Number(invoice.taxPercent), Number(invoice.taxAmount), Number(invoice.total), template);

      if (invoice.payments && invoice.payments.length > 0) {
        y += 10;
        doc.fontSize(10).fillColor(COLORS.dark).font('Helvetica-Bold').text('PAGOS REGISTRADOS', 50, y);
        y += 18;
        const methodLabels: Record<string, string> = { CASH: 'Efectivo', BANK_TRANSFER: 'Transferencia', CREDIT_CARD: 'T. Crédito', DEBIT_CARD: 'T. Débito', NEQUI: 'Nequi', DAVIPLATA: 'Daviplata', OTHER: 'Otro' };
        invoice.payments.forEach((p: any) => {
          doc.fontSize(9).fillColor(COLORS.gray).font('Helvetica');
          doc.text(`${formatDate(p.paidAt)} · ${methodLabels[p.method] ?? p.method}${p.reference ? ` · Ref: ${p.reference}` : ''}`, 50, y, { width: 380 });
          doc.fillColor(BASE_COLORS.green).font('Helvetica-Bold').text(formatCOP(Number(p.amount)), 432, y, { width: 130, align: 'right' });
          y += 16;
        });
        const balance = Number(invoice.total) - Number(invoice.paidAmount);
        if (balance > 0) {
          doc.fontSize(9).fillColor(COLORS.gray).font('Helvetica-Bold').text('Saldo pendiente:', 350, y, { width: 140, align: 'right' });
          doc.fillColor('#DC2626').text(formatCOP(balance), 494, y, { width: 68, align: 'right' });
        }
      }

      if (invoice.notes) {
        y += 20;
        doc.fontSize(9).fillColor(COLORS.gray).font('Helvetica-Bold').text('NOTAS:', 50, y);
        doc.fillColor(COLORS.dark).font('Helvetica').fontSize(9).text(invoice.notes, 50, y + 14, { width: 512 });
      }

      const pageCount = (doc as any).bufferedPageRange().count;
      for (let i = 0; i < pageCount; i++) {
        doc.switchToPage(i);
        doc.fontSize(8).fillColor(COLORS.gray).text(
          `Factura ${invoice.number} · Página ${i + 1} de ${pageCount}`,
          50, 740, { align: 'center', width: 512 },
        );
      }

      doc.end();
    });
  }
}
