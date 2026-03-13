import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let _sql: NeonQueryFunction<false, false> | null = null;

function getSql() {
  if (!_sql) {
    _sql = neon(process.env.DATABASE_URL!);
  }
  return _sql;
}

const sql = new Proxy({} as NeonQueryFunction<false, false>, {
  apply(_target, _thisArg, args) {
    return getSql()(...(args as [TemplateStringsArray, ...unknown[]]));
  },
  get(_target, prop) {
    return Reflect.get(getSql(), prop);
  },
});

// ──────────────────────────────────────
// Types
// ──────────────────────────────────────

export interface Article {
  id: number;
  title: string;
  url: string;
  source: "naver" | "yna";
  keyword: string | null;
  publisher: string | null;
  published_at: string | null;
  collected_at: string;
  notified: boolean;
  notified_at: string | null;
  // newspaper 기반 품질 향상 필드
  summary: string | null;
  authors: string | null;
  top_image: string | null;
  extracted_keywords: string | null;
  quality_score: number | null;
}

export interface Keyword {
  id: number;
  keyword: string;
  category: string;
  is_active: boolean;
  created_at: string;
}

export interface ArticleFilters {
  source?: string;
  keyword?: string;
  date?: string;
  page?: number;
  limit?: number;
}

export interface ArticleStats {
  today: number;
  bySource: { naver: number; yna: number };
  byCategory: Record<string, number>;
}

// ──────────────────────────────────────
// DB 초기화 (테이블 생성)
// ──────────────────────────────────────

export async function initDB() {
  await sql`
    CREATE TABLE IF NOT EXISTS articles (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL UNIQUE,
      source TEXT NOT NULL,
      keyword TEXT,
      publisher TEXT,
      published_at TIMESTAMP,
      collected_at TIMESTAMP DEFAULT NOW(),
      notified BOOLEAN DEFAULT false,
      notified_at TIMESTAMP,
      summary TEXT,
      authors TEXT,
      top_image TEXT,
      extracted_keywords TEXT,
      quality_score INTEGER
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_articles_notified
    ON articles (notified) WHERE notified = false
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_articles_source_collected
    ON articles (source, collected_at DESC)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS keywords (
      id SERIAL PRIMARY KEY,
      keyword TEXT NOT NULL UNIQUE,
      category TEXT,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
}

// ──────────────────────────────────────
// Articles
// ──────────────────────────────────────

export async function insertArticle(
  article: Omit<Article, "id" | "collected_at" | "notified" | "notified_at">
): Promise<Article | null> {
  const rows = await sql`
    INSERT INTO articles (title, url, source, keyword, publisher, published_at, summary, authors, top_image, extracted_keywords, quality_score)
    VALUES (${article.title}, ${article.url}, ${article.source}, ${article.keyword}, ${article.publisher}, ${article.published_at}, ${article.summary}, ${article.authors}, ${article.top_image}, ${article.extracted_keywords}, ${article.quality_score})
    ON CONFLICT (url) DO NOTHING
    RETURNING *
  `;
  return (rows[0] as Article) ?? null;
}

export async function getUnnotifiedArticles(since: Date): Promise<Article[]> {
  const rows = await sql`
    SELECT * FROM articles
    WHERE notified = false AND collected_at >= ${since.toISOString()}
    ORDER BY collected_at DESC
  `;
  return rows as Article[];
}

export async function markAsNotified(ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  await sql`
    UPDATE articles
    SET notified = true, notified_at = NOW()
    WHERE id = ANY(${ids})
  `;
}

export async function getArticles(
  filters: ArticleFilters
): Promise<{ articles: Article[]; total: number }> {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const offset = (page - 1) * limit;

  // 필터 조합에 따라 쿼리 분기
  if (filters.source && filters.keyword && filters.date) {
    const countResult = await sql`
      SELECT COUNT(*) as count FROM articles
      WHERE source = ${filters.source} AND keyword = ${filters.keyword} AND collected_at::date = ${filters.date}
    `;
    const rows = await sql`
      SELECT * FROM articles
      WHERE source = ${filters.source} AND keyword = ${filters.keyword} AND collected_at::date = ${filters.date}
      ORDER BY collected_at DESC LIMIT ${limit} OFFSET ${offset}
    `;
    return { articles: rows as Article[], total: Number(countResult[0].count) };
  }
  if (filters.source && filters.keyword) {
    const countResult = await sql`
      SELECT COUNT(*) as count FROM articles WHERE source = ${filters.source} AND keyword = ${filters.keyword}
    `;
    const rows = await sql`
      SELECT * FROM articles WHERE source = ${filters.source} AND keyword = ${filters.keyword}
      ORDER BY collected_at DESC LIMIT ${limit} OFFSET ${offset}
    `;
    return { articles: rows as Article[], total: Number(countResult[0].count) };
  }
  if (filters.source) {
    const countResult = await sql`
      SELECT COUNT(*) as count FROM articles WHERE source = ${filters.source}
    `;
    const rows = await sql`
      SELECT * FROM articles WHERE source = ${filters.source}
      ORDER BY collected_at DESC LIMIT ${limit} OFFSET ${offset}
    `;
    return { articles: rows as Article[], total: Number(countResult[0].count) };
  }
  if (filters.keyword) {
    const countResult = await sql`
      SELECT COUNT(*) as count FROM articles WHERE keyword = ${filters.keyword}
    `;
    const rows = await sql`
      SELECT * FROM articles WHERE keyword = ${filters.keyword}
      ORDER BY collected_at DESC LIMIT ${limit} OFFSET ${offset}
    `;
    return { articles: rows as Article[], total: Number(countResult[0].count) };
  }
  if (filters.date) {
    const countResult = await sql`
      SELECT COUNT(*) as count FROM articles WHERE collected_at::date = ${filters.date}
    `;
    const rows = await sql`
      SELECT * FROM articles WHERE collected_at::date = ${filters.date}
      ORDER BY collected_at DESC LIMIT ${limit} OFFSET ${offset}
    `;
    return { articles: rows as Article[], total: Number(countResult[0].count) };
  }

  // 필터 없음
  const countResult = await sql`SELECT COUNT(*) as count FROM articles`;
  const rows = await sql`
    SELECT * FROM articles ORDER BY collected_at DESC LIMIT ${limit} OFFSET ${offset}
  `;
  return { articles: rows as Article[], total: Number(countResult[0].count) };
}

export async function getStats(): Promise<ArticleStats> {
  const todayResult = await sql`
    SELECT COUNT(*) as count FROM articles
    WHERE collected_at::date = CURRENT_DATE
  `;

  const bySourceResult = await sql`
    SELECT source, COUNT(*) as count FROM articles
    WHERE collected_at::date = CURRENT_DATE
    GROUP BY source
  `;

  const byCategoryResult = await sql`
    SELECT k.category, COUNT(a.id) as count
    FROM articles a
    JOIN keywords k ON a.keyword = k.keyword
    WHERE a.collected_at::date = CURRENT_DATE
    GROUP BY k.category
  `;

  const bySource = { naver: 0, yna: 0 };
  for (const row of bySourceResult) {
    if (row.source === "naver") bySource.naver = Number(row.count);
    if (row.source === "yna") bySource.yna = Number(row.count);
  }

  const byCategory: Record<string, number> = {};
  for (const row of byCategoryResult) {
    byCategory[row.category as string] = Number(row.count);
  }

  return {
    today: Number(todayResult[0].count),
    bySource,
    byCategory,
  };
}

// ──────────────────────────────────────
// Keywords
// ──────────────────────────────────────

export async function getKeywords(): Promise<Keyword[]> {
  const rows = await sql`SELECT * FROM keywords ORDER BY category, keyword`;
  return rows as Keyword[];
}

export async function getActiveKeywords(): Promise<Keyword[]> {
  const rows = await sql`
    SELECT * FROM keywords WHERE is_active = true ORDER BY category, keyword
  `;
  return rows as Keyword[];
}

export async function createKeyword(
  keyword: string,
  category: string
): Promise<Keyword> {
  const rows = await sql`
    INSERT INTO keywords (keyword, category) VALUES (${keyword}, ${category})
    RETURNING *
  `;
  return rows[0] as Keyword;
}

export async function updateKeyword(
  id: number,
  data: Partial<Pick<Keyword, "is_active" | "category">>
): Promise<Keyword> {
  if (data.is_active !== undefined && data.category !== undefined) {
    const rows = await sql`
      UPDATE keywords SET is_active = ${data.is_active}, category = ${data.category}
      WHERE id = ${id} RETURNING *
    `;
    return rows[0] as Keyword;
  }
  if (data.is_active !== undefined) {
    const rows = await sql`
      UPDATE keywords SET is_active = ${data.is_active}
      WHERE id = ${id} RETURNING *
    `;
    return rows[0] as Keyword;
  }
  if (data.category !== undefined) {
    const rows = await sql`
      UPDATE keywords SET category = ${data.category}
      WHERE id = ${id} RETURNING *
    `;
    return rows[0] as Keyword;
  }
  throw new Error("No update fields provided");
}

export async function deleteKeyword(id: number): Promise<void> {
  await sql`DELETE FROM keywords WHERE id = ${id}`;
}
