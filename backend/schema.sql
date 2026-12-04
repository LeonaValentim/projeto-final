-- Schema do banco de dados EstudaFácil (PostgreSQL)

CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  nome_curso VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tarefas (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  disciplina VARCHAR(120) NOT NULL,
  titulo VARCHAR(200) NOT NULL,
  prazo VARCHAR(120) NOT NULL,
  concluida BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tarefas_user_id ON tarefas(user_id);

CREATE TABLE IF NOT EXISTS sessoes_estudo (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  disciplina VARCHAR(120) NOT NULL DEFAULT 'Estudo Geral',
  minutos INTEGER NOT NULL CHECK (minutos > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessoes_estudo_user_id ON sessoes_estudo(user_id);
