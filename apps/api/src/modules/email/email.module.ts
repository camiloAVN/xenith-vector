import { Module } from '@nestjs/common';
import { TemplatesController } from './templates/templates.controller';
import { TemplatesService } from './templates/templates.service';
import { CampaignsController } from './campaigns/campaigns.controller';
import { CampaignsService } from './campaigns/campaigns.service';
import { EmailSendingService } from './sending/email-sending.service';
import { SendingController } from './sending/sending.controller';

@Module({
  controllers: [TemplatesController, CampaignsController, SendingController],
  providers: [TemplatesService, CampaignsService, EmailSendingService],
  exports: [EmailSendingService],
})
export class EmailModule {}
