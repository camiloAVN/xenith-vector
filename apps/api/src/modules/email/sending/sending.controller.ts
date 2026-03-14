import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { EmailSendingService } from './email-sending.service';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { IsString, IsOptional, IsObject } from 'class-validator';

class SendEmailDto {
  @IsString()
  contactId!: string;
  @IsString()
  templateId!: string;
  @IsOptional()
  @IsObject()
  variables?: Record<string, string>;
}

@RequireModule('email')
@UseGuards(ModuleGuard)
@Controller('email/send')
export class SendingController {
  constructor(private readonly svc: EmailSendingService) {}

  @Post()
  send(@Body() dto: SendEmailDto, @CurrentTenantId() tenantId: string) {
    return this.svc.sendToContact(dto.contactId, dto.templateId, dto.variables, tenantId);
  }
}
