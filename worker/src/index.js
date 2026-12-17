// MY SPECIAL Recipe — AI 프록시 (Cloudflare Worker)
// 브라우저 대신 이 서버가 Claude API를 호출해서 API 키가 공개되지 않게 해요.
//
// 환경 변수
//   ANTHROPIC_API_KEY  (secret)  wrangler secret put ANTHROPIC_API_KEY
//   ALLOWED_ORIGINS    쉼표로 구분한 허용 주소. 예: https://your-id.github.io
//   MODEL              사용할 모델 (기본: claude-sonnet-5-5)

const MAX_PROMPT = 8000;          // 앱이 보내는 프롬프트 길이 상한
const MAX_IMAGE_B64 = 5_000_000;  // base64 기준 약 3.7MB
const IMAGE_TYPES = /^image\/(jpeg|png|webp|gif)$/;

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "")
      .split(",").map((s) => s.trim()).filter(Boolean);
    const originOk = allowed.length === 0 || allowed.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": originOk ? (origin || "*") : "null",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type",
      "Vary": "Origin",
    };

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const url = new URL(req.url);
    if (url.pathname !== "/api/ai" || req.method !== "POST") return json({ error: "not_found" }, 404, cors);
    if (!originOk) return json({ error: "forbidden_origin" }, 403, cors);
    if (!env.ANTHROPIC_API_KEY) return json({ error: "server_not_configured" }, 500, cors);

    let body;
    try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400, cors); }
    const { prompt, image, webSearch } = body || {};

    if (typeof prompt !== "string" || !prompt || prompt.length > MAX_PROMPT) {
      return json({ error: "bad_prompt" }, 400, cors);
    }
    if (image && (typeof image.data !== "string" || image.data.length > MAX_IMAGE_B64 || !IMAGE_TYPES.test(image.media_type || ""))) {
      return json({ error: "bad_image" }, 400, cors);
    }

    const content = [];
    if (image) content.push({ type: "image", source: { type: "base64", media_type: image.media_type, data: image.data } });
    content.push({ type: "text", text: prompt });

    const messages = [{ role: "user", content }];
    const payload = {
      model: env.MODEL || "claude-sonnet-5-5",
      max_tokens: 2048,
      system: "Reply with exactly one JSON object and nothing else. No markdown fences.",
      messages,
    };
    if (webSearch) payload.tools = [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }];

    // 웹 검색 중 서버가 턴을 잠시 멈추면(pause_turn) 이어서 요청해요.
    let text = "";
    for (let i = 0; i < 4; i++) {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (r.status === 429) return json({ error: "rate_limited" }, 429, cors);
      if (!r.ok) return json({ error: "upstream", status: r.status }, 502, cors);
      const d = await r.json();
      text = (d.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
      if (d.stop_reason === "pause_turn") { messages.push({ role: "assistant", content: d.content }); continue; }
      break;
    }

    const result = extractJson(text);
    if (!result) return json({ error: "no_json" }, 502, cors);
    return json({ result }, 200, cors);
  },
};

function extractJson(text) {
  if (!text) return null;
  const s = text.indexOf("{"), e = text.lastIndexOf("}");
  if (s < 0 || e <= s) return null;
  try { return JSON.parse(text.slice(s, e + 1)); } catch { return null; }
}

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, "content-type": "application/json; charset=utf-8" } });
}
