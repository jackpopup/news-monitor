/**
 * 카카오톡 나에게 보내기 API 클라이언트
 * https://developers.kakao.com/docs/latest/ko/message/rest-api#default-template-msg-me
 */

import type { Article } from "./db";

const KAKAO_SEND_URL =
  "https://kapi.kakao.com/v2/api/talk/memo/default/send";
const KAKAO_REFRESH_URL = "https://kauth.kakao.com/oauth/token";

/**
 * Access Token 가져오기 (만료 시 자동 갱신)
 */
async function getAccessToken(): Promise<string> {
  const token = process.env.KAKAO_ACCESS_TOKEN;
  if (!token) {
    throw new Error("[kakao] KAKAO_ACCESS_TOKEN이 설정되지 않았습니다");
  }
  return token;
}

/**
 * Refresh Token으로 Access Token 갱신
 */
export async function refreshAccessToken(): Promise<{
  access_token: string;
  refresh_token?: string;
}> {
  const res = await fetch(KAKAO_REFRESH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: process.env.KAKAO_REST_API_KEY!,
      refresh_token: process.env.KAKAO_REFRESH_TOKEN!,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`[kakao] 토큰 갱신 실패: ${err}`);
  }

  return res.json();
}

/**
 * 카카오톡 나에게 보내기 - 텍스트 메시지
 */
async function sendTextMessage(text: string, link?: string): Promise<boolean> {
  const token = await getAccessToken();

  const templateObject = {
    object_type: "text",
    text,
    link: {
      web_url: link ?? "",
      mobile_web_url: link ?? "",
    },
  };

  const res = await fetch(KAKAO_SEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      template_object: JSON.stringify(templateObject),
    }),
  });

  if (res.status === 401) {
    // Token 만료 → 갱신 시도
    console.log("[kakao] Access Token 만료, 갱신 시도...");
    try {
      const newTokens = await refreshAccessToken();
      // 갱신된 토큰으로 재시도 (env 변수는 런타임에서 변경 불가하므로 직접 사용)
      const retryRes = await fetch(KAKAO_SEND_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${newTokens.access_token}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          template_object: JSON.stringify(templateObject),
        }),
      });
      return retryRes.ok;
    } catch (e) {
      console.error("[kakao] 토큰 갱신 후 재전송 실패:", e);
      return false;
    }
  }

  if (!res.ok) {
    console.error(`[kakao] 전송 실패: ${res.status}`);
    return false;
  }

  return true;
}

/**
 * 카카오톡 나에게 보내기 - 단건 (네이버 개별 기사)
 */
export async function sendToMe(article: {
  title: string;
  keyword: string;
  publisher: string;
  url: string;
}): Promise<boolean> {
  const text = [
    `📰 [네이버] ${article.keyword}`,
    `─────────────`,
    article.title,
    `- ${article.publisher}`,
    `🔗 ${article.url}`,
  ].join("\n");

  return sendTextMessage(text, article.url);
}

/**
 * 카카오톡 나에게 보내기 - 묶음 (연합뉴스용)
 */
export async function sendBatchToMe(articles: Article[]): Promise<boolean> {
  if (articles.length === 0) return true;

  const list = articles
    .slice(0, 10)
    .map((a) => `• ${a.title}`)
    .join("\n");

  const text = [
    `📰 [연합뉴스 1시간 요약]`,
    `─────────────`,
    list,
    `─────────────`,
    `총 ${articles.length}건`,
  ].join("\n");

  return sendTextMessage(text);
}

/**
 * 모닝 리포트 전송
 */
export async function sendMorningReport(
  date: string,
  articles: { naver: Article[]; yna: Article[] }
): Promise<boolean> {
  const naverList = articles.naver
    .slice(0, 5)
    .map((a) => `• ${a.title}`)
    .join("\n");

  const ynaList = articles.yna
    .slice(0, 5)
    .map((a) => `• ${a.title}`)
    .join("\n");

  const naverExtra =
    articles.naver.length > 5
      ? `\n• (외 ${articles.naver.length - 5}건)`
      : "";
  const ynaExtra =
    articles.yna.length > 5 ? `\n• (외 ${articles.yna.length - 5}건)` : "";

  const total = articles.naver.length + articles.yna.length;

  const text = [
    `☀️ [모닝 리포트] ${date}`,
    `─────────────`,
    `📰 네이버 뉴스 ${articles.naver.length}건`,
    naverList + naverExtra,
    ``,
    `📰 연합뉴스 ${articles.yna.length}건`,
    ynaList + ynaExtra,
    `─────────────`,
    `총 ${total}건`,
  ].join("\n");

  return sendTextMessage(text);
}
