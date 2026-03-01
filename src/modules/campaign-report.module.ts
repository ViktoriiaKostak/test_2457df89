import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { CampaignReport } from '../entities/campaign-report.entity';
import { CampaignReportRepository } from '../repositories/campaign-report.repository';
import { CampaignReportService } from '../services/campaign-report.service';
import { ProbationApiService } from '../services/probation-api.service';
import { CampaignReportController } from '../controllers/campaign-report.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CampaignReport]), HttpModule],
  controllers: [CampaignReportController],
  providers: [CampaignReportRepository, CampaignReportService, ProbationApiService],
  exports: [CampaignReportService, ProbationApiService],
})
export class CampaignReportModule {}
