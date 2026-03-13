/**
 * 기사 품질 향상 모듈
 * newspaper (codelucas/newspaper) 핵심 알고리즘을 TypeScript로 구현
 *
 * - 본문 추출 (광고/네비게이션 제거)
 * - 메타데이터 추출 (저자, 이미지, OG 태그)
 * - 자동 요약 (문장 가중치 기반)
 * - 키워드 자동 추출
 */

import * as cheerio from "cheerio";

// ──────────────────────────────────────
// Types
// ──────────────────────────────────────

export interface ExtractedArticle {
  title: string;
  text: string;
  summary: string;
  keywords: string[];
  authors: string[];
  topImage: string | null;
  publishDate: string | null;
  metaDescription: string | null;
  qualityScore: number; // 0~100
}

// ──────────────────────────────────────
// 한국어 불용어 (stopwords)
// ──────────────────────────────────────

const KO_STOPWORDS = new Set([
  "이", "그", "저", "것", "수", "등", "들", "및", "에", "의", "가", "을",
  "를", "은", "는", "로", "으로", "와", "과", "도", "에서", "까지", "부터",
  "대한", "위해", "때문", "통해", "따라", "관련", "대해", "있다", "없다",
  "하다", "되다", "않다", "같다", "위한", "있는", "없는", "하는", "되는",
  "한다", "된다", "했다", "됐다", "이다", "인", "했다", "이번", "지난",
  "올해", "내년", "오늘", "어제", "최근", "현재", "앞으로", "또한",
  "하지만", "그러나", "한편", "다만", "기자", "뉴스", "보도", "매체",
]);

// 보일러플레이트 패턴 (제거 대상 CSS 클래스/ID)
const BOILERPLATE_PATTERNS = [
  /sidebar/i, /footer/i, /header/i, /nav/i, /comment/i, /social/i,
  /share/i, /related/i, /recommend/i, /ad[s_]?/i, /banner/i,
  /breadcrumb/i, /copyright/i, /popup/i, /modal/i, /menu/i,
  /login/i, /subscribe/i, /newsletter/i, /widget/i,
];

// ──────────────────────────────────────
// 메인 추출 함수
// ──────────────────────────────────────

/**
 * URL에서 기사를 가져와 분석
 */
export async function extractFromUrl(url: string): Promise<ExtractedArticle | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return null;
    const html = await res.text();
    return extractFromHtml(html, url);
  } catch {
    return null;
  }
}

/**
 * HTML에서 기사 추출
 */
export function extractFromHtml(html: string, url?: string): ExtractedArticle {
  const $ = cheerio.load(html);

  // 1. 메타데이터 추출
  const title = extractTitle($);
  const authors = extractAuthors($);
  const topImage = extractTopImage($, url);
  const publishDate = extractPublishDate($);
  const metaDescription = extractMetaDescription($);

  // 2. 보일러플레이트 제거
  removeBoilerplate($);

  // 3. 본문 추출 (Gravity 기반 스코어링)
  const text = extractContent($);

  // 4. 자동 요약
  const summary = summarize(title, text);

  // 5. 키워드 추출
  const keywords = extractKeywords(text);

  // 6. 품질 점수
  const qualityScore = calculateQualityScore(text, title, authors, topImage);

  return {
    title,
    text,
    summary,
    keywords,
    authors,
    topImage,
    publishDate,
    metaDescription,
    qualityScore,
  };
}

// ──────────────────────────────────────
// 메타데이터 추출
// ──────────────────────────────────────

function extractTitle($: cheerio.CheerioAPI): string {
  // 우선순위: og:title → <title> → h1
  const ogTitle = $('meta[property="og:title"]').attr("content");
  if (ogTitle) return ogTitle.trim();

  const titleTag = $("title").text();
  if (titleTag) {
    // " - 매체명" 등 제거
    return titleTag.split(/\s*[|\-–—]\s*/)[0].trim();
  }

  const h1 = $("h1").first().text();
  return h1.trim();
}

function extractAuthors($: cheerio.CheerioAPI): string[] {
  const authors: Set<string> = new Set();

  // meta author
  const metaAuthor = $('meta[name="author"]').attr("content");
  if (metaAuthor) authors.add(metaAuthor.trim());

  // schema.org author
  $('[itemprop="author"]').each((_, el) => {
    const name = $(el).text().trim();
    if (name && name.length < 30) authors.add(name);
  });

  // 기자 패턴 (한국 뉴스 특화)
  const bodyText = $("body").text();
  const reporterPattern = /([가-힣]{2,4})\s*기자/g;
  let match;
  while ((match = reporterPattern.exec(bodyText)) !== null) {
    if (match[1].length >= 2 && match[1].length <= 4) {
      authors.add(match[1] + " 기자");
    }
    if (authors.size >= 3) break;
  }

  return Array.from(authors);
}

function extractTopImage($: cheerio.CheerioAPI, baseUrl?: string): string | null {
  // og:image 우선
  const ogImage = $('meta[property="og:image"]').attr("content");
  if (ogImage) return resolveUrl(ogImage, baseUrl);

  // twitter:image
  const twitterImage = $('meta[name="twitter:image"]').attr("content");
  if (twitterImage) return resolveUrl(twitterImage, baseUrl);

  // 본문 내 첫 번째 큰 이미지
  const articleImg = $("article img, .article img, #article img").first().attr("src");
  if (articleImg) return resolveUrl(articleImg, baseUrl);

  return null;
}

function extractPublishDate($: cheerio.CheerioAPI): string | null {
  // meta 태그들
  const dateSelectors = [
    'meta[property="article:published_time"]',
    'meta[name="pubdate"]',
    'meta[name="publish_date"]',
    'meta[name="date"]',
    'meta[property="og:article:published_time"]',
  ];

  for (const selector of dateSelectors) {
    const content = $(selector).attr("content");
    if (content) {
      const parsed = new Date(content);
      if (!isNaN(parsed.getTime())) return parsed.toISOString();
    }
  }

  // time 태그
  const timeEl = $("time[datetime]").first().attr("datetime");
  if (timeEl) {
    const parsed = new Date(timeEl);
    if (!isNaN(parsed.getTime())) return parsed.toISOString();
  }

  return null;
}

function extractMetaDescription($: cheerio.CheerioAPI): string | null {
  return (
    $('meta[property="og:description"]').attr("content") ??
    $('meta[name="description"]').attr("content") ??
    null
  );
}

// ──────────────────────────────────────
// 본문 추출 (Gravity 기반)
// ──────────────────────────────────────

function removeBoilerplate($: cheerio.CheerioAPI): void {
  // 스크립트, 스타일 제거
  $("script, style, noscript, iframe, svg").remove();

  // 보일러플레이트 패턴 매칭으로 제거
  $("[class], [id]").each((_, el) => {
    const $el = $(el);
    const classId = `${$el.attr("class") ?? ""} ${$el.attr("id") ?? ""}`;
    for (const pattern of BOILERPLATE_PATTERNS) {
      if (pattern.test(classId)) {
        $el.remove();
        return;
      }
    }
  });
}

function extractContent($: cheerio.CheerioAPI): string {
  // 기사 본문 영역 후보
  const candidates = [
    $("article"),
    $('[itemprop="articleBody"]'),
    $(".article-body, .article_body, .article-content, .article_content"),
    $(".news-body, .news_body, .news-content, .news_content"),
    $("#article-body, #articleBody, #article_body"),
    $(".story-body, .story_body"),
  ];

  // 후보 중 가장 텍스트가 많은 것 사용
  let bestNode: cheerio.Cheerio<any> | null = null;
  let bestScore = 0;

  for (const candidate of candidates) {
    if (candidate.length === 0) continue;
    const score = scoreNode($, candidate);
    if (score > bestScore) {
      bestScore = score;
      bestNode = candidate;
    }
  }

  // 후보가 없으면 body의 p 태그들에서 Gravity 스코어링
  if (!bestNode || bestScore < 10) {
    bestNode = findBestContentNode($);
  }

  if (!bestNode) return "";

  // 텍스트 추출 및 정리
  const paragraphs: string[] = [];
  bestNode.find("p").each((_, el) => {
    const text = $(el).text().trim();
    if (text.length > 20) {
      paragraphs.push(text);
    }
  });

  // p 태그가 없으면 전체 텍스트
  if (paragraphs.length === 0) {
    return cleanText(bestNode.text());
  }

  return paragraphs.join("\n\n");
}

/**
 * Gravity 기반 노드 스코어링
 * newspaper의 핵심 알고리즘: 불용어 수 + 링크 밀도로 콘텐츠 노드 식별
 */
function scoreNode($: cheerio.CheerioAPI, node: cheerio.Cheerio<any>): number {
  const text = node.text().trim();
  if (text.length < 50) return 0;

  // 불용어 카운트 (많을수록 실제 기사 내용일 가능성 높음)
  const words = text.split(/\s+/);
  const stopwordCount = words.filter((w) => KO_STOPWORDS.has(w)).length;

  // 링크 밀도 (높으면 네비게이션일 가능성)
  const linkText = node.find("a").text().length;
  const linkDensity = text.length > 0 ? linkText / text.length : 1;

  if (linkDensity >= 0.5) return 0; // 링크가 50% 이상이면 네비게이션

  return stopwordCount * 2 + text.length / 100 - linkDensity * 50;
}

/**
 * body에서 가장 콘텐츠가 많은 노드 찾기
 */
function findBestContentNode($: cheerio.CheerioAPI): cheerio.Cheerio<any> | null {
  let bestNode: any | null = null;
  let bestScore = 0;

  $("div, section, main").each((_, el) => {
    const $el = $(el);
    const score = scoreNode($, $el);
    if (score > bestScore) {
      bestScore = score;
      bestNode = el;
    }
  });

  return bestNode ? $(bestNode) : null;
}

// ──────────────────────────────────────
// 자동 요약 (4-factor weighted scoring)
// ──────────────────────────────────────

/**
 * newspaper의 4가지 가중치 기반 요약
 * 1. 제목 관련도 (1.5x)
 * 2. 키워드 빈도 (2.0x)
 * 3. 문장 길이 적정성 (1.0x)
 * 4. 문장 위치 (1.0x)
 */
export function summarize(title: string, text: string, maxSentences: number = 3): string {
  if (!text || text.length < 100) return text;

  const sentences = splitSentences(text);
  if (sentences.length <= maxSentences) return text;

  const titleWords = new Set(
    title
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !KO_STOPWORDS.has(w))
  );

  // 단어 빈도 계산
  const wordFreq = new Map<string, number>();
  for (const sentence of sentences) {
    for (const word of sentence.split(/\s+/)) {
      if (word.length >= 2 && !KO_STOPWORDS.has(word)) {
        wordFreq.set(word, (wordFreq.get(word) ?? 0) + 1);
      }
    }
  }

  // 각 문장에 점수 부여
  const scored = sentences.map((sentence, idx) => {
    const words = sentence.split(/\s+/).filter((w) => w.length >= 2);

    // 1. 제목 관련도 (1.5x)
    const titleRelevance =
      words.filter((w) => titleWords.has(w)).length / Math.max(words.length, 1);

    // 2. 키워드 빈도 (2.0x)
    const keywordScore =
      words.reduce((sum, w) => sum + (wordFreq.get(w) ?? 0), 0) /
      Math.max(words.length, 1);
    const maxFreq = Math.max(...wordFreq.values(), 1);
    const normalizedKeyword = keywordScore / maxFreq;

    // 3. 문장 길이 적정성 (1.0x) — 20~40자가 최적
    const lenScore = words.length >= 5 && words.length <= 25 ? 1 : 0.5;

    // 4. 문장 위치 (1.0x) — 앞부분(0~30%)과 중간(20~50%) 높은 점수
    const position = idx / sentences.length;
    const posScore = position < 0.3 ? 1 : position < 0.5 ? 0.7 : 0.3;

    const total =
      titleRelevance * 1.5 +
      normalizedKeyword * 2.0 +
      lenScore * 1.0 +
      posScore * 1.0;

    return { sentence, score: total, idx };
  });

  // 상위 N개 선택 후 원래 순서로 정렬
  const topSentences = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.idx - b.idx)
    .map((s) => s.sentence);

  return topSentences.join(" ");
}

// ──────────────────────────────────────
// 키워드 추출 (빈도 기반)
// ──────────────────────────────────────

/**
 * 본문에서 상위 키워드 추출
 */
export function extractKeywords(text: string, topN: number = 10): string[] {
  if (!text) return [];

  const wordFreq = new Map<string, number>();
  const words = text.split(/\s+/);

  for (const word of words) {
    // 2글자 이상, 불용어 아닌 것
    const cleaned = word.replace(/[^가-힣a-zA-Z0-9]/g, "");
    if (cleaned.length >= 2 && !KO_STOPWORDS.has(cleaned)) {
      wordFreq.set(cleaned, (wordFreq.get(cleaned) ?? 0) + 1);
    }
  }

  // 빈도 정규화: freq / totalWords * 1.5 + 1
  const totalWords = words.length || 1;
  const scored = Array.from(wordFreq.entries())
    .map(([word, freq]) => ({
      word,
      score: (freq / totalWords) * 1.5 + 1,
      freq,
    }))
    .filter((item) => item.freq >= 2) // 최소 2번 이상 등장
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);

  return scored.map((s) => s.word);
}

// ──────────────────────────────────────
// 품질 점수
// ──────────────────────────────────────

function calculateQualityScore(
  text: string,
  title: string,
  authors: string[],
  topImage: string | null
): number {
  let score = 0;

  // 본문 길이 (최대 40점)
  if (text.length > 500) score += 40;
  else if (text.length > 200) score += 25;
  else if (text.length > 50) score += 10;

  // 제목 존재 (15점)
  if (title && title.length > 5) score += 15;

  // 저자 존재 (15점)
  if (authors.length > 0) score += 15;

  // 이미지 존재 (10점)
  if (topImage) score += 10;

  // 문단 구조 (최대 20점)
  const paragraphs = text.split("\n\n").filter((p) => p.length > 20);
  if (paragraphs.length >= 3) score += 20;
  else if (paragraphs.length >= 1) score += 10;

  return Math.min(100, score);
}

// ──────────────────────────────────────
// 유틸리티
// ──────────────────────────────────────

function splitSentences(text: string): string[] {
  // 한국어 문장 분리: 다/요/음/임 + 마침표 또는 마침표 뒤 공백
  return text
    .split(/(?<=[.!?다요음임])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);
}

function cleanText(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function resolveUrl(url: string, baseUrl?: string): string {
  if (url.startsWith("http")) return url;
  if (!baseUrl) return url;
  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return url;
  }
}
