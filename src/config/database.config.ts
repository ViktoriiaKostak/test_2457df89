import 'dotenv/config';
import { DataSource } from 'typeorm';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { CampaignReport } from '../entities/campaign-report.entity';

const connectionOptions = {
  type: 'postgres' as const,
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || undefined,
  database: process.env.DB_NAME || 'campaign_reports_db',
};

export const databaseConfig: TypeOrmModuleOptions = {
  ...connectionOptions,
  entities: [CampaignReport],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
  migrationsRun: true,
  migrations: ['dist/migrations/*.js'],
} as TypeOrmModuleOptions;

const dataSource = new DataSource({
  ...connectionOptions,
  entities: [__dirname + '/../entities/*.entity{.ts,.js}'],
  migrations: [__dirname + '/../migrations/*{.ts,.js}'],
});

export default dataSource;
