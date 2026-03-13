/**
 * 네이버 뉴스 검색 API 클라이언트
 * https://developers.naver.com/docs/serviceapi/search/news/news.md
 */

export interface NaverNewsItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  originallink: string;
}

interface NaverSearchResponse {
  lastBuildDate: string;
  total: number;
  start: number;
  display: number;
  items: NaverNewsItem[];
}

/**
 * 네이버 뉴스 검색 API 호출
 * @param keyword 검색 키워드
 * @param display 결과 수 (기본 10, 최대 100)
 */
export async function searchNews(
  keyword: string,
  display: number = 10
): Promise<NaverNewsItem[]> {
  const clientId = process.env.NAVER_CLIENT_ID;
  const clientSecret = process.env.NAVER_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error("[naver] API 키가 설정되지 않았습니다");
    return [];
  }

  const url = new URL("https://openapi.naver.com/v1/search/news.json");
  url.searchParams.set("query", keyword);
  url.searchParams.set("display", String(display));
  url.searchParams.set("sort", "date"); // 최신순

  const res = await fetch(url.toString(), {
    headers: {
      "X-Naver-Client-Id": clientId,
      "X-Naver-Client-Secret": clientSecret,
    },
  });

  if (!res.ok) {
    console.error(`[naver] API 에러: ${res.status} ${res.statusText}`);
    return [];
  }

  const data: NaverSearchResponse = await res.json();

  // HTML 태그 제거 (네이버 API 응답에 <b> 태그 포함)
  return data.items.map((item) => ({
    ...item,
    title: stripHtml(item.title),
    description: stripHtml(item.description),
  }));
}

function stripHtml(str: string): string {
  return str.replace(/<[^>]*>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
