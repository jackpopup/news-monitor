/**
 * 연합뉴스 과학/기술 페이지 크롤러
 * 대상: https://www.yna.co.kr/industry/technology-science
 */

import * as cheerio from "cheerio";

export interface YnaArticle {
  title: string;
  url: string;
  publishedAt: string;
}

const YNA_URL = "https://www.yna.co.kr/industry/technology-science";

/**
 * 연합뉴스 과학/기술 페이지 크롤링
 */
export async function crawlTechScience(): Promise<YnaArticle[]> {
  const res = await fetch(YNA_URL, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    },
  });

  if (!res.ok) {
    console.error(`[yna] 크롤링 에러: ${res.status} ${res.statusText}`);
    return [];
  }

  const html = await res.text();
  const $ = cheerio.load(html);
  const articles: YnaArticle[] = [];

  // 연합뉴스 기사 리스트 파싱
  $(".list-type038 .item-box01").each((_, el) => {
    const $el = $(el);
    const $link = $el.find("a.tit-wrap");
    const title = $link.find(".tit-news").text().trim();
    const href = $link.attr("href");
    const dateText = $el.find(".txt-time").text().trim();

    if (title && href) {
      const url = href.startsWith("http")
        ? href
        : `https://www.yna.co.kr${href}`;

      articles.push({
        title,
        url,
        publishedAt: parseDateText(dateText),
      });
    }
  });

  // 다른 셀렉터도 시도 (페이지 구조 변경 대비)
  if (articles.length === 0) {
    $("article a, .news-con a").each((_, el) => {
      const $el = $(el);
      const title = $el.text().trim();
      const href = $el.attr("href");

      if (title && href && href.includes("/AKR")) {
        const url = href.startsWith("http")
          ? href
          : `https://www.yna.co.kr${href}`;

        articles.push({
          title,
          url,
          publishedAt: new Date().toISOString(),
        });
      }
    });
  }

  return articles;
}

/**
 * 시간 범위 내 기사 필터링
 * @param articles 기사 목록
 * @param hours 몇 시간 이내 기사만
 */
export function filterByTimeRange(
  articles: YnaArticle[],
  hours: number
): YnaArticle[] {
  const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);

  return articles.filter((article) => {
    const pubDate = new Date(article.publishedAt);
    return pubDate >= cutoff;
  });
}

/**
 * 연합뉴스 날짜 텍스트 파싱
 * "2026-03-13 10:30" 또는 "10:30" 등의 형식 처리
 */
function parseDateText(dateText: string): string {
  if (!dateText) return new Date().toISOString();

  // "2026-03-13 10:30" 형식
  if (dateText.match(/\d{4}-\d{2}-\d{2}/)) {
    return new Date(dateText).toISOString();
  }

  // "03-13 10:30" 형식
  if (dateText.match(/\d{2}-\d{2}\s+\d{2}:\d{2}/)) {
    const year = new Date().getFullYear();
    return new Date(`${year}-${dateText}`).toISOString();
  }

  // "10:30" 형식 (오늘 날짜)
  if (dateText.match(/\d{2}:\d{2}/)) {
    const today = new Date().toISOString().split("T")[0];
    return new Date(`${today}T${dateText}:00`).toISOString();
  }

  return new Date().toISOString();
}
