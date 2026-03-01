import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseConfig } from './config/database.config';
import { CampaignReportModule } from './modules/campaign-report.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(databaseConfig),
    CampaignReportModule,
  ],
})
export class AppModule {}
