import {
  Controller,
  Get,
  Post,
  Query,
  HttpCode,
  Logger,
  BadRequestException,
  Body,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  CampaignReportService,
  GetReportsQuery,
  GetAggregatedQuery,
} from '../services/campaign-report.service';
import { ProbationApiService } from '../services/probation-api.service';
import { Observable } from 'rxjs';
import { mergeMap, map, toArray } from 'rxjs/operators';

const ALLOWED_EVENT_NAMES = ['install', 'purchase'] as const;
export type EventName = (typeof ALLOWED_EVENT_NAMES)[number];

@ApiTags('Campaign Reports')
@Controller('api/campaign-reports')
export class CampaignReportController {
  private readonly logger = new Logger(CampaignReportController.name);

  constructor(
    private readonly campaignReportService: CampaignReportService,
    private readonly probationApiService: ProbationApiService,
  ) {}

  @Post('sync')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Synchronize campaign data',
    description: 'Fetch campaign data from Probation API and save/update in database',
  })
  @ApiQuery({
    name: 'from_date',
    required: true,
    type: String,
    description: 'Start date in ISO 8601 format (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss)',
  })
  @ApiQuery({
    name: 'to_date',
    required: true,
    type: String,
    description: 'End date in ISO 8601 format',
  })
  @ApiQuery({
    name: 'event_name',
    required: true,
    enum: ['install', 'purchase'],
    description: 'Event name: install or purchase',
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Maximum number of records to fetch from API (integer, 1–1000)',
  })
  @ApiResponse({
    status: 200,
    description: 'Data synchronized successfully',
    schema: {
      example: {
        success: true,
        message: 'Successfully synced 50 campaign reports',
        savedCount: 50,
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
  })
  @ApiResponse({
    status: 502,
    description: 'Failed to fetch data from Probation API',
  })
  syncCampaignData(
    @Query('from_date') fromDateStr: string,
    @Query('to_date') toDateStr: string,
    @Query('event_name') eventName: string,
    @Query('take') take?: string,
  ): Observable<any> {
    const fromDate = this.parseDate(fromDateStr);
    const toDate = this.parseDate(toDateStr);
    let takeNum: number | undefined;
    if (take !== undefined && take !== null && take !== '') {
      const num = Number(take);
      if (!Number.isInteger(num) || num < 1 || num > 1000) {
        throw new BadRequestException(
          'take must be an integer between 1 and 1000',
        );
      }
      takeNum = num;
    }

    if (!fromDate || !toDate) {
      throw new BadRequestException(
        'Invalid date format. Please use ISO 8601 format (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss)',
      );
    }

    if (fromDate >= toDate) {
      throw new BadRequestException('from_date must be before to_date');
    }

    const event = eventName?.trim();
    if (!event || !ALLOWED_EVENT_NAMES.includes(event as EventName)) {
      throw new BadRequestException(
        `event_name must be one of: ${ALLOWED_EVENT_NAMES.join(', ')}`,
      );
    }

    this.logger.log(
      `Syncing campaign data from ${fromDate} to ${toDate}, event_name=${event}`,
    );

    return this.probationApiService.getCampaignData(fromDate, toDate, event, takeNum).pipe(
      mergeMap((data) => {
        if (!data || data.length === 0) {
          return new Observable((observer) => {
            observer.next({
              success: true,
              message: 'No data found for the specified date range',
              savedCount: 0,
            });
            observer.complete();
          });
        }

        return this.campaignReportService.saveOrUpdateReports(data).pipe(
          toArray(),
          map((savedReports) => ({
            success: true,
            message: `Successfully synced ${savedReports.length} campaign reports`,
            savedCount: savedReports.length,
          })),
        );
      }),
    );
  }

  @Get()
  @ApiOperation({
    summary: 'Get campaign reports',
    description: 'Retrieve campaign reports with filtering and pagination',
  })
  @ApiQuery({
    name: 'from_date',
    required: true,
    type: String,
    description: 'Start date in ISO 8601 format',
  })
  @ApiQuery({
    name: 'to_date',
    required: true,
    type: String,
    description: 'End date in ISO 8601 format',
  })
  @ApiQuery({
    name: 'event_name',
    required: false,
    enum: ['install', 'purchase'],
    description: 'Filter by event name: install or purchase',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Records per page (default: 10)',
  })
  @ApiResponse({
    status: 200,
    description: 'Campaign reports retrieved successfully',
    schema: {
      example: {
        data: [
          {
            id: 'uuid',
            campaign: 'Summer Sale',
            campaign_id: 'camp_123',
            ad_id: 'ad_789',
            event_name: 'install',
            event_time: '2024-01-15T10:30:00Z',
          },
        ],
        total: 150,
        page: 1,
        limit: 10,
        totalPages: 15,
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
  })
  getCampaignReports(
    @Query('from_date') fromDateStr: string,
    @Query('to_date') toDateStr: string,
    @Query('event_name') eventName?: string,
    @Query('page') pageStr?: string,
    @Query('limit') limitStr?: string,
  ) {
    const fromDate = this.parseDate(fromDateStr);
    const toDate = this.parseDate(toDateStr);

    if (!fromDate || !toDate) {
      throw new BadRequestException(
        'Invalid date format. Please use ISO 8601 format (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss)',
      );
    }

    if (fromDate >= toDate) {
      throw new BadRequestException('from_date must be before to_date');
    }

    if (
      eventName !== undefined &&
      eventName !== null &&
      !ALLOWED_EVENT_NAMES.includes(eventName.trim() as EventName)
    ) {
      throw new BadRequestException(
        `event_name must be one of: ${ALLOWED_EVENT_NAMES.join(', ')}`,
      );
    }

    const page = pageStr ? parseInt(pageStr, 10) : 1;
    const limit = limitStr ? parseInt(limitStr, 10) : 10;

    if (page < 1 || limit < 1) {
      throw new BadRequestException('page and limit must be positive integers');
    }

    const query: GetReportsQuery = {
      fromDate,
      toDate,
      eventName: eventName?.trim(),
      page,
      limit,
    };

    return this.campaignReportService.getReports(query);
  }

  @Get('aggregated')
  @ApiOperation({
    summary: 'Aggregated event counts by ad_id and date',
    description:
      'Returns count of specified event per each unique ad_id and date in the range (with pagination)',
  })
  @ApiQuery({
    name: 'from_date',
    required: true,
    type: String,
    description: 'Start date (YYYY-MM-DD or ISO 8601)',
  })
  @ApiQuery({
    name: 'to_date',
    required: true,
    type: String,
    description: 'End date (YYYY-MM-DD or ISO 8601)',
  })
  @ApiQuery({
    name: 'event_name',
    required: true,
    enum: ['install', 'purchase'],
    description: 'Event name to aggregate',
  })
  @ApiQuery({
    name: 'take',
    required: false,
    type: Number,
    description: 'Page size (default: 10)',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiResponse({
    status: 200,
    description: 'Aggregated counts by ad_id and date',
    schema: {
      example: {
        data: [{ ad_id: 'ad_1', date: '2024-01-15', count: 42 }],
        total: 100,
        page: 1,
        limit: 10,
        totalPages: 10,
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid parameters' })
  getAggregated(
    @Query('from_date') fromDateStr: string,
    @Query('to_date') toDateStr: string,
    @Query('event_name') eventName: string,
    @Query('take') takeStr?: string,
    @Query('page') pageStr?: string,
  ) {
    const fromDate = this.parseDate(fromDateStr);
    const toDate = this.parseDate(toDateStr);
    if (!fromDate || !toDate) {
      throw new BadRequestException(
        'Invalid date format. Use YYYY-MM-DD or ISO 8601',
      );
    }
    if (fromDate >= toDate) {
      throw new BadRequestException('from_date must be before to_date');
    }
    const event = eventName?.trim();
    if (!event || !ALLOWED_EVENT_NAMES.includes(event as EventName)) {
      throw new BadRequestException(
        `event_name must be one of: ${ALLOWED_EVENT_NAMES.join(', ')}`,
      );
    }
    const take = takeStr ? parseInt(takeStr, 10) : 10;
    const page = pageStr ? parseInt(pageStr, 10) : 1;
    if (take < 1 || page < 1) {
      throw new BadRequestException('take and page must be positive integers');
    }
    const query: GetAggregatedQuery = {
      fromDate,
      toDate,
      eventName: event,
      take,
      page,
    };
    return this.campaignReportService.getAggregatedByAdIdAndDate(query);
  }

  @Get('by-ad')
  @ApiOperation({
    summary: 'Get reports by advertisement ID',
    description: 'Retrieve all reports for a specific advertisement within a date range',
  })
  @ApiQuery({
    name: 'ad_id',
    required: true,
    type: String,
    description: 'Advertisement ID',
  })
  @ApiQuery({
    name: 'from_date',
    required: true,
    type: String,
    description: 'Start date in ISO 8601 format',
  })
  @ApiQuery({
    name: 'to_date',
    required: true,
    type: String,
    description: 'End date in ISO 8601 format',
  })
  @ApiResponse({
    status: 200,
    description: 'Ad reports retrieved successfully',
    isArray: true,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
  })
  getReportsByAd(
    @Query('ad_id') adId: string,
    @Query('from_date') fromDateStr: string,
    @Query('to_date') toDateStr: string,
  ) {
    if (!adId) {
      throw new BadRequestException('ad_id is required');
    }

    const fromDate = this.parseDate(fromDateStr);
    const toDate = this.parseDate(toDateStr);

    if (!fromDate || !toDate) {
      throw new BadRequestException(
        'Invalid date format. Please use ISO 8601 format (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss)',
      );
    }

    if (fromDate >= toDate) {
      throw new BadRequestException('from_date must be before to_date');
    }

    return this.campaignReportService.getReportsByAdIdAndDateRange(
      adId,
      fromDate,
      toDate,
    );
  }

  private parseDate(dateStr: string): Date | null {
    if (!dateStr) {
      return null;
    }

    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? null : date;
  }
}
