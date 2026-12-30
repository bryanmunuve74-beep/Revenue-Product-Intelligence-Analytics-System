import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../.env') })

const { Pool } = pg

const poolConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.PGHOST || '127.0.0.1',
      port: Number(process.env.HOST_DB_PORT || process.env.PGPORT) || 5433,
      user: process.env.POSTGRES_USER || process.env.PGUSER || 'p2_user',
      password:
        process.env.POSTGRES_PASSWORD ||
        process.env.PGPASSWORD ||
        'p2_dev_only_password',
      database:
        process.env.POSTGRES_DB || process.env.PGDATABASE || 'project2_analytics',
    }

export const pool = new Pool(poolConfig)

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err)
})