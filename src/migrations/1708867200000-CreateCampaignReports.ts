import { MigrationInterface, QueryRunner, Table, TableUnique, TableIndex } from 'typeorm';

export class CreateCampaignReports1708867200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'campaign_reports',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'campaign',
            type: 'varchar',
          },
          {
            name: 'campaign_id',
            type: 'varchar',
          },
          {
            name: 'adgroup',
            type: 'varchar',
          },
          {
            name: 'adgroup_id',
            type: 'varchar',
          },
          {
            name: 'ad',
            type: 'varchar',
          },
          {
            name: 'ad_id',
            type: 'varchar',
          },
          {
            name: 'client_id',
            type: 'varchar',
          },
          {
            name: 'event_name',
            type: 'varchar',
          },
          {
            name: 'event_time',
            type: 'timestamp',
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    await queryRunner.createUniqueConstraint(
      'campaign_reports',
      new TableUnique({
        columnNames: ['event_time', 'client_id', 'event_name'],
        name: 'UQ_campaign_reports_event_time_client_id_event_name',
      }),
    );

    await queryRunner.createIndex(
      'campaign_reports',
      new TableIndex({
        columnNames: ['ad_id', 'event_time'],
        name: 'IDX_campaign_reports_ad_id_event_time',
      }),
    );

    await queryRunner.createIndex(
      'campaign_reports',
      new TableIndex({
        columnNames: ['client_id'],
        name: 'IDX_campaign_reports_client_id',
      }),
    );

    await queryRunner.createIndex(
      'campaign_reports',
      new TableIndex({
        columnNames: ['event_time'],
        name: 'IDX_campaign_reports_event_time',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('campaign_reports', true);
  }
}
