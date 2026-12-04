import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from './db.js';

const app = express();
app.use(cors());
app.use(express.json());

const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
const JWT_SECRET = process.env.JWT_SECRET || (!isProd ? 'chave_secreta_estudafacil_2026' : '');

if (!JWT_SECRET) {
  throw new Error('Variável JWT_SECRET obrigatória em produção.');
}

// Middleware de autenticação JWT
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !/^Bearer\s+/i.test(authHeader)) {
    return res.status(401).json({ erro: 'Token de autenticação não enviado.' });
  }

  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
  }
}

function formatarErroPg(err) {
  if (err?.errors && Array.isArray(err.errors)) {
    return err.errors.map((e) => e.message).join(' | ');
  }
  return err?.message || String(err);
}

// ==========================================
// ROTA INICIAL (TESTE DE CONEXÃO COM POSTGRES)
// ==========================================
app.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      status: 'API EstudaFácil online com PostgreSQL!',
      hora_banco: result.rows[0].now,
    });
  } catch (err) {
    console.error('Erro detalhado PostgreSQL:', err);
    res.status(500).json({ erro: 'Falha ao conectar no PostgreSQL: ' + formatarErroPg(err) });
  }
});

// ==========================================
// AUTENTICAÇÃO (LOGIN E CADASTRO DIRETO NO POSTGRES)
// ==========================================
app.post('/api/auth/entrar-ou-criar', async (req, res) => {
  const { nome_curso, email, senha } = req.body || {};

  if (typeof email !== 'string' || typeof senha !== 'string' || !email.trim() || !senha) {
    return res.status(400).json({ erro: 'E-mail e senha são obrigatórios.' });
  }

  const emailLimpo = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
    return res.status(400).json({ erro: 'Informe um e-mail válido.' });
  }

  try {
    // 1. Verifica se o usuário já existe no PostgreSQL
    const busca = await pool.query('SELECT * FROM usuarios WHERE email = $1', [emailLimpo]);

    if (busca.rows.length > 0) {
      const usuario = busca.rows[0];
      const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);

      if (!senhaValida) {
        return res.status(401).json({ erro: 'Senha incorreta para este e-mail.' });
      }

      const token = jwt.sign(
        { id: usuario.id, email: usuario.email, nome_curso: usuario.nome_curso },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.json({
        token,
        user: {
          id: usuario.id,
          email: usuario.email,
          user_metadata: { nome_curso: usuario.nome_curso },
        },
      });
    }

    // 2. Se não existe, cria o novo cadastro no PostgreSQL
    if (typeof nome_curso !== 'string' || !nome_curso.trim()) {
      return res.status(400).json({
        erro: 'Para primeiro acesso, preencha também o Nome do Estudante / Curso.',
      });
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    const novo = await pool.query(
      'INSERT INTO usuarios (nome_curso, email, senha_hash) VALUES ($1, $2, $3) RETURNING id, nome_curso, email',
      [nome_curso.trim(), emailLimpo, senhaHash]
    );

    const usuarioCriado = novo.rows[0];
    const token = jwt.sign(
      { id: usuarioCriado.id, email: usuarioCriado.email, nome_curso: usuarioCriado.nome_curso },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      token,
      user: {
        id: usuarioCriado.id,
        email: usuarioCriado.email,
        user_metadata: { nome_curso: usuarioCriado.nome_curso },
      },
    });
  } catch (err) {
    if (err?.code === '23505') {
      return res.status(409).json({ erro: 'E-mail já cadastrado. Tente entrar com sua senha.' });
    }
    console.error(err);
    return res.status(500).json({ erro: 'Erro no banco PostgreSQL: ' + formatarErroPg(err) });
  }
});

// ==========================================
// CRUD DE TAREFAS
// ==========================================
app.get('/api/tarefas', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM tarefas WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: formatarErroPg(err) });
  }
});

app.post('/api/tarefas', authMiddleware, async (req, res) => {
  const { disciplina, titulo, prazo } = req.body || {};

  if (
    typeof disciplina !== 'string' ||
    !disciplina.trim() ||
    typeof titulo !== 'string' ||
    !titulo.trim() ||
    typeof prazo !== 'string' ||
    !prazo.trim()
  ) {
    return res.status(400).json({ erro: 'Disciplina, título e prazo são obrigatórios.' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO tarefas (user_id, disciplina, titulo, prazo, concluida) VALUES ($1, $2, $3, $4, false) RETURNING *',
      [req.user.id, disciplina.trim(), titulo.trim(), prazo.trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ erro: formatarErroPg(err) });
  }
});

app.put('/api/tarefas/:id', authMiddleware, async (req, res) => {
  const { disciplina, titulo, prazo, concluida } = req.body || {};

  if (disciplina !== undefined && (typeof disciplina !== 'string' || !disciplina.trim())) {
    return res.status(400).json({ erro: 'Disciplina não pode ficar vazia.' });
  }
  if (titulo !== undefined && (typeof titulo !== 'string' || !titulo.trim())) {
    return res.status(400).json({ erro: 'Título não pode ficar vazio.' });
  }
  if (prazo !== undefined && (typeof prazo !== 'string' || !prazo.trim())) {
    return res.status(400).json({ erro: 'Prazo não pode ficar vazio.' });
  }
  if (concluida !== undefined && typeof concluida !== 'boolean') {
    return res.status(400).json({ erro: 'Campo concluida deve ser booleano.' });
  }

  try {
    const result = await pool.query(
      `UPDATE tarefas
       SET disciplina = COALESCE($1, disciplina),
           titulo = COALESCE($2, titulo),
           prazo = COALESCE($3, prazo),
           concluida = COALESCE($4, concluida)
       WHERE id = $5 AND user_id = $6
       RETURNING *`,
      [
        disciplina !== undefined ? disciplina.trim() : null,
        titulo !== undefined ? titulo.trim() : null,
        prazo !== undefined ? prazo.trim() : null,
        concluida ?? null,
        req.params.id,
        req.user.id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    if (err?.code === '22P02') {
      return res.status(400).json({ erro: 'ID de tarefa inválido.' });
    }
    res.status(400).json({ erro: formatarErroPg(err) });
  }
});

app.delete('/api/tarefas/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM tarefas WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    res.status(204).send();
  } catch (err) {
    if (err?.code === '22P02') {
      return res.status(400).json({ erro: 'ID de tarefa inválido.' });
    }
    res.status(400).json({ erro: formatarErroPg(err) });
  }
});

// ==========================================
// SESSÕES DE ESTUDO (FOCO)
// ==========================================
app.get('/api/foco', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM sessoes_estudo WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ erro: formatarErroPg(err) });
  }
});

app.post('/api/foco', authMiddleware, async (req, res) => {
  const { disciplina, minutos } = req.body || {};

  const minutosFinal = minutos === undefined || minutos === null ? 25 : Number(minutos);
  if (!Number.isInteger(minutosFinal) || minutosFinal <= 0 || minutosFinal > 1440) {
    return res.status(400).json({ erro: 'Informe uma duração válida em minutos (entre 1 e 1440).' });
  }

  const disciplinaFinal =
    typeof disciplina === 'string' && disciplina.trim() ? disciplina.trim() : 'Estudo Geral';

  try {
    const result = await pool.query(
      'INSERT INTO sessoes_estudo (user_id, disciplina, minutos) VALUES ($1, $2, $3) RETURNING *',
      [req.user.id, disciplinaFinal, minutosFinal]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ erro: formatarErroPg(err) });
  }
});

// ==========================================
// INICIALIZAÇÃO DO SERVIDOR
// ==========================================
const PORT = process.env.PORT || 3333;
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Backend PostgreSQL rodando em http://localhost:${PORT}`);
  });
}

export default app;
