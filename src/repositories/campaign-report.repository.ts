import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { CampaignReport } from '../entities/campaign-report.entity';

export interface AggregatedByAdRow {
  ad_id: string;
  date: string;
  count: string;
}

export interface FindReportsFilter {
  fromDate: Date;
  toDate: Date;
  eventName?: string;
}

@Injectable()
export class CampaignReportRepository {
  constructor(
    @InjectRepository(CampaignReport)
    private readonly repo: Repository<CampaignReport>,
  ) {}

  findOneByUnique(
    eventTime: Date,
    clientId: string,
    eventName: string,
  ): Promise<CampaignReport | null> {
    return this.repo.findOne({
      where: {
        event_time: eventTime,
        client_id: clientId,
        event_name: eventName,
      },
    });
  }

  save(report: CampaignReport): Promise<CampaignReport> {
    return this.repo.save(report);
  }

  create(data: Partial<CampaignReport>): CampaignReport {
    return this.repo.create(data);
  }

  findAndCount(
    filter: FindReportsFilter,
    skip: number,
    take: number,
  ): Promise<[CampaignReport[], number]> {
    const where: Record<string, unknown> = {
      event_time: Between(filter.fromDate, filter.toDate),
    };
    if (filter.eventName) {
      where.event_name = filter.eventName;
    }
    return this.repo.findAndCount({
      where,
      order: { event_time: 'DESC' },
      skip,
      take,
    });
  }

  findByAdIdAndDateRange(
    adId: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<CampaignReport[]> {
    return this.repo.find({
      where: {
        ad_id: adId,
        event_time: Between(fromDate, toDate),
      },
      order: { event_time: 'DESC' },
    });
  }

  async findAggregatedByAdIdAndDate(
    fromDate: Date,
    toDate: Date,
    eventName: string,
    skip: number,
    take: number,
  ): Promise<{ rows: AggregatedByAdRow[]; total: number }> {
    const dateExpr = 'CAST(r.event_time AS DATE)';
    const qb = this.repo
      .createQueryBuilder('r')
      .select('r.ad_id', 'ad_id')
      .addSelect(dateExpr, 'date')
      .addSelect('COUNT(*)', 'count')
      .where('r.event_time BETWEEN :fromDate AND :toDate', {
        fromDate,
        toDate,
      })
      .andWhere('r.event_name = :eventName', { eventName })
      .groupBy('r.ad_id')
      .addGroupBy(dateExpr)
      .orderBy('r.ad_id')
      .addOrderBy('date');

    const subQuery = this.repo
      .createQueryBuilder('r')
      .select('r.ad_id')
      .addSelect(dateExpr, 'dt')
      .where('r.event_time BETWEEN :fromDate AND :toDate', { fromDate, toDate })
      .andWhere('r.event_name = :eventName', { eventName })
      .groupBy('r.ad_id')
      .addGroupBy(dateExpr);

    const countQb = this.repo.manager
      .createQueryBuilder()
      .select('COUNT(*)', 'cnt')
      .from(`(${subQuery.getQuery()})`, 'sq')
      .setParameters(subQuery.getParameters());

    const [totalResult, rawRows] = await Promise.all([
      countQb.getRawOne<{ cnt: string }>(),
      qb.skip(skip).take(take).getRawMany<AggregatedByAdRow>(),
    ]);

    const total = parseInt(totalResult?.cnt ?? '0', 10);
    return { rows: rawRows, total };
  }
}
