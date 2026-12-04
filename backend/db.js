import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('Variável DATABASE_URL não definida no ambiente (.env).');
}

const isLocalhost =
  connectionString.includes('localhost') || connectionString.includes('127.0.0.1');

const pool = new Pool({
  connectionString,
  ssl:
    process.env.PGSSL === 'true' || (!isLocalhost && process.env.PGSSL !== 'false')
      ? { rejectUnauthorized: false }
      : false,
});

pool.on('error', (err) => {
  console.error('Erro inesperado no pool do PostgreSQL:', err);
});

export default pool;
