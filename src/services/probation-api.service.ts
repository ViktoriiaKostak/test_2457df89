import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { Observable, throwError } from 'rxjs';
import { map, catchError, retry } from 'rxjs/operators';
import * as csv from 'csv-parse/sync';

export interface CampaignData {
  campaign: string;
  campaign_id: string;
  adgroup: string;
  adgroup_id: string;
  ad: string;
  ad_id: string;
  client_id: string;
  event_name: string;
  event_time: string;
  [key: string]: any;
}

@Injectable()
export class ProbationApiService {
  private readonly logger = new Logger(ProbationApiService.name);
  private readonly apiKey = process.env.PROBATION_API_KEY;
  private readonly apiUrl = process.env.PROBATION_API_URL;

  constructor(private readonly httpService: HttpService) {}

  getCampaignData(
    fromDate: Date,
    toDate: Date,
    eventName: string,
    take?: number,
  ): Observable<CampaignData[]> {
    const fromDateStr = this.formatDateForApi(fromDate);
    const toDateStr = this.formatDateForApi(toDate);

    const params = {
      from_date: fromDateStr,
      to_date: toDateStr,
      event_name: eventName,
      ...(take && { take }),
    };

    const endpoint = `${this.apiUrl}/tasks/campaign/reports`;
    this.logger.log(`Fetching from: ${endpoint}`);
    this.logger.log(`Params: ${JSON.stringify(params)}`);

    return this.httpService
      .get(endpoint, {
        params,
        headers: {
          'x-api-key': this.apiKey,
        },
      })
      .pipe(
        retry(2),
        map((response) => {
          const csvData = response.data?.data?.csv;
          if (!csvData) {
            this.logger.warn('No CSV data in response');
            return [];
          }

          try {
            const records = csv.parse(csvData, {
              columns: true,
              skip_empty_lines: true,
            });

            this.logger.log(
              `Successfully fetched and parsed ${records.length} records from Probation API`,
            );
            return records as CampaignData[];
          } catch (parseError) {
            const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown error';
            this.logger.error(`Error parsing CSV: ${errorMsg}`);
            return [];
          }
        }),
        catchError((error) => {
          this.logger.error(
            `Error fetching from Probation API: ${error.message}`,
          );
          this.logger.error(`Status: ${error.response?.status}`);

          return throwError(
            () =>
              new HttpException(
                `Failed to fetch data from Probation API: ${error.message}`,
                HttpStatus.BAD_GATEWAY,
              ),
          );
        }),
      );
  }

  private formatDateForApi(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }
}
