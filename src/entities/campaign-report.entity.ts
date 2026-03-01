import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  Index,
} from 'typeorm';

@Entity('campaign_reports')
@Unique(['event_time', 'client_id', 'event_name'])
@Index(['ad_id', 'event_time'])
@Index(['client_id'])
@Index(['event_time'])
export class CampaignReport {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  campaign!: string;

  @Column()
  campaign_id!: string;

  @Column()
  adgroup!: string;

  @Column()
  adgroup_id!: string;

  @Column()
  ad!: string;

  @Column()
  ad_id!: string;

  @Column()
  client_id!: string;

  @Column()
  event_name!: string;

  @Column('timestamp')
  event_time!: Date;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
