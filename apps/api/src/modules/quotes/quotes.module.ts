import { Module } from '@nestjs/common';
import { QuotesController } from './quotes/quotes.controller';
import { QuotesService } from './quotes/quotes.service';
import { InvoicesController } from './invoices/invoices.controller';
import { InvoicesService } from './invoices/invoices.service';
import { PdfService } from './pdf/pdf.service';

@Module({
  controllers: [QuotesController, InvoicesController],
  providers: [QuotesService, InvoicesService, PdfService],
})
export class QuotesModule {}
