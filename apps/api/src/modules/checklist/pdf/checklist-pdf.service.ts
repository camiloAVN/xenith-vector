import { Injectable } from '@nestjs/common';
import * as PDFDocument from 'pdfkit';
import type { PdfTemplateConfig } from '../../quotes/pdf/pdf.service';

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
  checked: '#059669',
};

@Injectable()
export class ChecklistPdfService {
  private createDoc(): PDFKit.PDFDocument {
    const Doc = (PDFDocument as any).default ?? PDFDocument;
    return new Doc({ size: 'LETTER', margin: 50, bufferPages: true });
  }

  async generateChecklistPdf(checklist: any, template?: PdfTemplateConfig): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = this.createDoc();
      const buffers: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      const primaryColor = template?.primaryColor ?? '#4F46E5';
      const COLORS = { ...BASE_COLORS, primary: primaryColor };

      const tenantName = checklist.quote?.tenant?.name ?? 'Xenith Vector';
      const pageWidth = 612;

      // ── Header ────────────────────────────────────────────────────────────
      doc.rect(0, 0, pageWidth, 90).fill(COLORS.primary);

      if (template?.logoBase64) {
        try {
          const base64Data = template.logoBase64.replace(/^data:image\/[a-z+]+;base64,/, '');
          const logoBuffer = Buffer.from(base64Data, 'base64');
          doc.image(logoBuffer, 50, 12, { fit: [220, 66] });
        } catch {
          doc.fontSize(22).fillColor(COLORS.white).font('Helvetica-Bold').text(template?.companyName ?? tenantName, 50, 28, { width: 300 });
          doc.fontSize(10).fillColor('rgba(255,255,255,0.8)').font('Helvetica').text(template?.tagline ?? 'RIDER / CHECKLIST DE EVENTO', 50, 52);
        }
      } else {
        doc.fontSize(22).fillColor(COLORS.white).font('Helvetica-Bold').text(template?.companyName ?? tenantName, 50, 28, { width: 300 });
        doc.fontSize(10).fillColor('rgba(255,255,255,0.8)').font('Helvetica').text(template?.tagline ?? 'RIDER / CHECKLIST DE EVENTO', 50, 52);
      }

      doc.fontSize(14).fillColor(COLORS.white).font('Helvetica-Bold').text('CHECKLIST', 350, 24, { width: 212, align: 'right' });
      doc.fontSize(11).fillColor('rgba(255,255,255,0.9)').font('Helvetica').text(checklist.quote?.number ?? '', 350, 46, { width: 212, align: 'right' });
      doc.fillColor(COLORS.dark);

      let y = 110;

      // ── Info boxes ────────────────────────────────────────────────────────
      const leftLines = [
        checklist.title,
        ...(checklist.project ? [`Proyecto: ${checklist.project.title}`] : []),
        ...(checklist.eventDate ? [`Fecha: ${formatDate(checklist.eventDate)}`] : []),
        ...(checklist.eventLocation ? [`Lugar: ${checklist.eventLocation}`] : []),
      ];
      const rightLines = [
        `Cotización: ${checklist.quote?.number ?? '—'}`,
        `Ítems: ${checklist.items?.length ?? 0}`,
        `Generado: ${formatDate(checklist.createdAt)}`,
        `Por: ${checklist.createdBy?.firstName ?? ''} ${checklist.createdBy?.lastName ?? ''}`,
      ];

      const boxH = Math.max(leftLines.length, rightLines.length) * 16 + 36;
      doc.rect(50, y, 240, boxH).fill(COLORS.light);
      doc.fontSize(9).fillColor(COLORS.gray).font('Helvetica-Bold').text('EVENTO', 62, y + 10);
      leftLines.forEach((line, i) => {
        doc.fontSize(9).fillColor(COLORS.dark).font('Helvetica').text(line, 62, y + 24 + i * 15, { width: 218 });
      });
      doc.rect(310, y, 252, boxH).fill(COLORS.light);
      doc.fontSize(9).fillColor(COLORS.gray).font('Helvetica-Bold').text('DETALLES', 322, y + 10);
      rightLines.forEach((line, i) => {
        doc.fontSize(9).fillColor(COLORS.dark).font('Helvetica').text(line, 322, y + 24 + i * 15, { width: 228 });
      });
      y += boxH + 20;

      // ── Notes ─────────────────────────────────────────────────────────────
      if (checklist.notes) {
        doc.rect(50, y, 512, 1).fill(COLORS.border);
        y += 8;
        doc.fontSize(8).fillColor(COLORS.gray).font('Helvetica-Bold').text('NOTAS:', 50, y);
        doc.fillColor(COLORS.dark).font('Helvetica').fontSize(8).text(checklist.notes, 50, y + 12, { width: 512 });
        y += 30;
      }

      // ── Table header ──────────────────────────────────────────────────────
      const drawTableHeader = (yPos: number) => {
        doc.rect(50, yPos, 512, 24).fill(COLORS.primary);
        doc.fillColor(COLORS.white).fontSize(8).font('Helvetica-Bold');
        doc.text('#',           56,  yPos + 8, { width: 20 });
        doc.text('Descripción', 80,  yPos + 8, { width: 260 });
        doc.text('Tipo',        344, yPos + 8, { width: 60 });
        doc.text('Cant.',       408, yPos + 8, { width: 35, align: 'right' });
        doc.text('Días',        447, yPos + 8, { width: 30, align: 'right' });
        doc.text('✓',           490, yPos + 8, { width: 68, align: 'center' });
        doc.fillColor(COLORS.dark);
        return yPos + 24;
      };

      y = drawTableHeader(y);

      // ── Table rows ────────────────────────────────────────────────────────
      const typeLabels: Record<string, string> = {
        RENTAL: 'Renta', SERVICE: 'Servicio', SALE: 'Venta',
        PRODUCT: 'Producto', CUSTOM: 'Personalizado',
      };

      (checklist.items ?? []).forEach((item: any, i: number) => {
        if (y > 690) {
          doc.addPage();
          y = 50;
          y = drawTableHeader(y);
        }
        const bg = i % 2 === 0 ? COLORS.white : COLORS.light;
        const rowH = 22;
        doc.rect(50, y, 512, rowH).fill(bg);

        doc.fillColor(COLORS.gray).fontSize(8).font('Helvetica');
        doc.text(String(i + 1), 56, y + 7, { width: 20 });

        doc.fillColor(COLORS.dark).font('Helvetica-Bold');
        doc.text(item.description, 80, y + 7, { width: 260 });

        doc.fillColor(COLORS.gray).font('Helvetica');
        doc.text(typeLabels[item.type] ?? item.type, 344, y + 7, { width: 60 });
        doc.text(String(item.quantity), 408, y + 7, { width: 35, align: 'right' });
        doc.text(item.days ? String(item.days) : '—', 447, y + 7, { width: 30, align: 'right' });

        // Checkbox
        const cbX = 494, cbY = y + 5, cbSize = 12;
        if (item.isChecked) {
          doc.rect(cbX, cbY, cbSize, cbSize).fill(COLORS.checked);
          doc.fillColor(COLORS.white).fontSize(9).font('Helvetica-Bold').text('✓', cbX, cbY + 1, { width: cbSize, align: 'center' });
        } else {
          doc.rect(cbX, cbY, cbSize, cbSize).stroke(COLORS.border);
        }

        doc.fillColor(COLORS.dark).font('Helvetica');
        y += rowH;
      });

      // ── Item count summary ─────────────────────────────────────────────────
      y += 12;
      doc.fontSize(9).fillColor(COLORS.gray).font('Helvetica').text(
        `Total de ítems: ${checklist.items?.length ?? 0}`,
        350, y, { width: 212, align: 'right' },
      );

      // ── Footer ────────────────────────────────────────────────────────────
      const pageCount = (doc as any).bufferedPageRange().count;
      for (let i = 0; i < pageCount; i++) {
        doc.switchToPage(i);
        doc.fontSize(8).fillColor(COLORS.gray).text(
          `Checklist ${checklist.quote?.number ?? ''} · ${checklist.title} · Página ${i + 1} de ${pageCount}`,
          50, 740, { align: 'center', width: 512 },
        );
      }

      doc.end();
    });
  }
}
