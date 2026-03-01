# Campaign Reports API

A NestJS application for managing and processing advertising campaign reports with PostgreSQL database integration.

## Project Structure

```
src/
├── config/
│   └── database.config.ts          # TypeORM configuration
├── controllers/
│   └── campaign-report.controller.ts  # API endpoints
├── entities/
│   └── campaign-report.entity.ts   # Database entity
├── migrations/
│   └── 1708867200000-CreateCampaignReports.ts  # Schema migration
├── modules/
│   └── campaign-report.module.ts   # Feature module
├── repositories/
│   └── campaign-report.repository.ts  # Data access layer
├── services/
│   ├── campaign-report.service.ts  # Business logic
│   └── probation-api.service.ts    # API integration
├── env.ts                          # Environment setup
├── app.module.ts                   # Root module
└── main.ts                         # Application bootstrap
```

## Technology Stack

- **Runtime:** Node.js 18+
- **Language:** TypeScript 5.9
- **Framework:** NestJS 11.1
- **Database:** PostgreSQL 12+
- **ORM:** TypeORM 0.3
- **Async:** RxJS 7.8
- **HTTP:** Axios with @nestjs/axios
- **Documentation:** Swagger/OpenAPI
- **Data Parsing:** csv-parse
- **Development:** ts-node, ts-loader

## Prerequisites

- Node.js 18 or higher
- PostgreSQL 12 or higher
- npm or yarn package manager

## Installation & Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

Edit `.env`:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=
DB_PASSWORD=
DB_NAME=campaign_reports_db
PROBATION_API_URL=https://probation.impulseapi.link
PROBATION_API_KEY=
PORT=3000
NODE_ENV=
```

### 3. Create Database
```bash
createdb campaign_reports_db
```

### 4. Build Project
```bash
npm run build
```

### 5. Start Application
```bash
npm run dev
```

Application runs at: **http://localhost:3000**

## API Documentation

Full interactive documentation available at:
**http://localhost:3000/api/docs**

### Endpoints

#### 1. Synchronize Campaign Data
**POST** `/api/campaign-reports/sync`

Fetches campaign data from Probation API and saves/updates in database.

**Query Parameters:**
- `from_date` (required): Date range start (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss)
- `to_date` (required): Date range end
- `event_name` (required): Event type - `install` or `purchase`
- `take` (optional): Number of records to fetch (1-1000, default: 10)

**Example:**
```bash
curl -X POST "http://localhost:3000/api/campaign-reports/sync?from_date=2026-02-25&to_date=2026-02-26&event_name=install&take=10"
```

**Response:**
```json
{
  "success": true,
  "message": "Successfully synced 50 campaign reports",
  "savedCount": 50
}
```

---

#### 2. Get Campaign Reports
**GET** `/api/campaign-reports`

Retrieve reports with filtering and pagination.

**Query Parameters:**
- `from_date` (required): Date range start
- `to_date` (required): Date range end
- `event_name` (optional): Filter by event - `install` or `purchase`
- `page` (optional): Page number (default: 1)
- `limit` (optional): Records per page (default: 10)

**Example:**
```bash
curl "http://localhost:3000/api/campaign-reports?from_date=2026-02-25&to_date=2026-02-26&event_name=install&page=1&limit=20"
```

**Response:**
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "campaign": "Summer Sale",
      "campaign_id": "d1127b97-ca5b-4d4a-b1ed-2137c35ffbbb",
      "adgroup": "ad-group-6AzbSm",
      "adgroup_id": "a3eb0d6f-7472-4fd7-85fa-a21e5567a4c0",
      "ad": "ad-9sWQUq",
      "ad_id": "226a3b2b-5b84-4e1f-b78a-ff8ab1d9a013",
      "client_id": "1d319a5f-d409-46d4-9011-7993c818caa2",
      "event_name": "install",
      "event_time": "2026-02-25T00:00:00Z",
      "created_at": "2026-02-27T10:30:00Z",
      "updated_at": "2026-02-27T10:30:00Z"
    }
  ],
  "total": 150,
  "page": 1,
  "limit": 20,
  "totalPages": 8
}
```

---

#### 3. Get Aggregated Reports by Ad and Date
**GET** `/api/campaign-reports/aggregated`

Returns count of events per unique ad_id and date with pagination.

**Query Parameters:**
- `from_date` (required): Date range start
- `to_date` (required): Date range end
- `event_name` (required): Event to aggregate - `install` or `purchase`
- `take` (optional): Page size (default: 10)
- `page` (optional): Page number (default: 1)

**Example:**
```bash
curl "http://localhost:3000/api/campaign-reports/aggregated?from_date=2026-02-25&to_date=2026-02-26&event_name=install&take=10&page=1"
```

**Response:**
```json
{
  "data": [
    {
      "ad_id": "226a3b2b-5b84-4e1f-b78a-ff8ab1d9a013",
      "date": "2026-02-25",
      "count": 42
    }
  ],
  "total": 100,
  "page": 1,
  "limit": 10,
  "totalPages": 10
}
```

---

#### 4. Get Reports by Advertisement ID
**GET** `/api/campaign-reports/by-ad`

Retrieve all reports for specific advertisement within date range.

**Query Parameters:**
- `ad_id` (required): Advertisement identifier
- `from_date` (required): Date range start
- `to_date` (required): Date range end

**Example:**
```bash
curl "http://localhost:3000/api/campaign-reports/by-ad?ad_id=226a3b2b-5b84-4e1f-b78a-ff8ab1d9a013&from_date=2026-02-25&to_date=2026-02-26"
```

**Response:**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "campaign": "Summer Sale",
    "ad_id": "226a3b2b-5b84-4e1f-b78a-ff8ab1d9a013",
    "event_name": "install",
    "event_time": "2026-02-25T00:00:00Z",
    "client_id": "1d319a5f-d409-46d4-9011-7993c818caa2"
  }
]
```

## Database Schema

### campaign_reports Table

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Auto-generated identifier |
| campaign | VARCHAR | NOT NULL | Campaign name |
| campaign_id | UUID | NOT NULL | Campaign identifier |
| adgroup | VARCHAR | NOT NULL | Ad group name |
| adgroup_id | UUID | NOT NULL | Ad group identifier |
| ad | VARCHAR | NOT NULL | Advertisement name |
| ad_id | UUID | NOT NULL | Advertisement identifier |
| client_id | UUID | NOT NULL | Client identifier |
| event_name | VARCHAR | NOT NULL | Event type (install, purchase) |
| event_time | TIMESTAMP | NOT NULL | Event timestamp |
| created_at | TIMESTAMP | DEFAULT NOW() | Record creation time |
| updated_at | TIMESTAMP | DEFAULT NOW() | Record update time |


## License

ISC
