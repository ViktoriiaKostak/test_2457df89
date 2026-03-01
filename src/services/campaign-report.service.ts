import { Injectable, Logger } from '@nestjs/common';
import { CampaignReport } from '../entities/campaign-report.entity';
import { CampaignData } from './probation-api.service';
import { CampaignReportRepository } from '../repositories/campaign-report.repository';
import { Observable, from } from 'rxjs';
import { mergeMap, map, catchError } from 'rxjs/operators';

export interface GetReportsQuery {
  fromDate: Date;
  toDate: Date;
  eventName?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GetAggregatedQuery {
  fromDate: Date;
  toDate: Date;
  eventName: string;
  page?: number;
  take?: number;
}

@Injectable()
export class CampaignReportService {
  private readonly logger = new Logger(CampaignReportService.name);

  constructor(private readonly campaignReportRepository: CampaignReportRepository) {}

  saveOrUpdateReports(campaignData: CampaignData[]): Observable<CampaignReport> {
    return from(campaignData).pipe(
      mergeMap((data) => this.saveOrUpdateSingleReport(data)),
      map((report) => {
        this.logger.debug(`Saved/Updated report with ad_id: ${report.ad_id}`);
        return report;
      }),
      catchError((error) => {
        this.logger.error(
          `Error saving/updating report: ${error.message}`,
          error.stack,
        );
        throw error;
      }),
    );
  }

  private async saveOrUpdateSingleReport(data: CampaignData): Promise<CampaignReport> {
    const eventTime = new Date(data.event_time);
    let report = await this.campaignReportRepository.findOneByUnique(
      eventTime,
      data.client_id,
      data.event_name,
    );

    if (report) {
      Object.assign(report, {
        campaign: data.campaign,
        campaign_id: data.campaign_id,
        adgroup: data.adgroup,
        adgroup_id: data.adgroup_id,
        ad: data.ad,
        ad_id: data.ad_id,
      });
      report = await this.campaignReportRepository.save(report);
    } else {
      report = this.campaignReportRepository.create({
        campaign: data.campaign,
        campaign_id: data.campaign_id,
        adgroup: data.adgroup,
        adgroup_id: data.adgroup_id,
        ad: data.ad,
        ad_id: data.ad_id,
        client_id: data.client_id,
        event_name: data.event_name,
        event_time: eventTime,
      });
      report = await this.campaignReportRepository.save(report);
    }

    return report;
  }

  getReports(query: GetReportsQuery): Observable<PaginatedResponse<CampaignReport>> {
    return from(this.queryReports(query));
  }

  private async queryReports(
    query: GetReportsQuery,
  ): Promise<PaginatedResponse<CampaignReport>> {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const [data, total] = await this.campaignReportRepository.findAndCount(
      {
        fromDate: query.fromDate,
        toDate: query.toDate,
        eventName: query.eventName,
      },
      skip,
      limit,
    );

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      total,
      page,
      limit,
      totalPages,
    };
  }

  getReportsByAdIdAndDateRange(
    adId: string,
    fromDate: Date,
    toDate: Date,
  ): Observable<CampaignReport[]> {
    return from(
      this.campaignReportRepository.findByAdIdAndDateRange(
        adId,
        fromDate,
        toDate,
      ),
    );
  }

  getAggregatedByAdIdAndDate(
    query: GetAggregatedQuery,
  ): Observable<PaginatedResponse<{ ad_id: string; date: string; count: number }>> {
    return from(this.queryAggregatedByAdIdAndDate(query));
  }

  private async queryAggregatedByAdIdAndDate(
    query: GetAggregatedQuery,
  ): Promise<PaginatedResponse<{ ad_id: string; date: string; count: number }>> {
    const page = query.page ?? 1;
    const take = query.take ?? 10;
    const skip = (page - 1) * take;

    const { rows, total } =
      await this.campaignReportRepository.findAggregatedByAdIdAndDate(
        query.fromDate,
        query.toDate,
        query.eventName,
        skip,
        take,
      );

    const totalPages = take > 0 ? Math.ceil(total / take) : 0;
    const data = rows.map((row) => ({
      ad_id: row.ad_id,
      date: row.date,
      count: parseInt(row.count, 10),
    }));

    return { data, total, page, limit: take, totalPages };
  }
}
