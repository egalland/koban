import { env } from "cloudflare:workers";
import { getChatGPTUser, chatGPTSignInPath, chatGPTSignOutPath } from "@/app/chatgpt-auth";
import { initialScore, type Scores, type Totals } from "@/lib/score";
import { publicName, rankingSQL, visibilitySQL } from "@/lib/scoring-server";

export const dynamic = "force-dynamic";
const reply = (body: Scores | { error: string }, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });

async function scores(owner?: string) {
  const db = env.DB!;
  const [mine, leaders] = await Promise.all([
    owner
      ? db
          .prepare("SELECT played,wins,total,best,alias FROM scores WHERE owner=?")
          .bind(owner)
          .first<Totals & { alias: string | null }>()
      : null,
    db
      .prepare(rankingSQL)
      .bind(owner ?? null)
      .all<{ alias: string; wins: number; total: number; mine: number | null }>(),
  ]);
  const { alias, ...personal } = mine || { ...initialScore, alias: null };
  return reply({
    signedIn: !!owner,
    personal,
    alias,
    accountPath: owner ? chatGPTSignOutPath("/") : chatGPTSignInPath("/#palmares"),
    ranking: leaders.results.map(({ alias, wins, total, mine }) => ({ alias, wins, total, mine: !!mine })),
  });
}

export async function GET() {
  return scores((await getChatGPTUser())?.userId);
}

// Le navigateur peut uniquement régler la visibilité de son propre palmarès.
export async function POST(request: Request) {
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return reply({ error: "Requête refusée." }, 403);
  const owner = (await getChatGPTUser())?.userId;
  if (!owner) return reply({ error: "Connecte-toi pour gérer le classement." }, 401);
  const raw = await request.text();
  let body;
  try {
    body = raw.length <= 256 && JSON.parse(raw);
  } catch {
    body = null;
  }
  if (!body || !Object.hasOwn(body, "alias") || Object.keys(body).length !== 1)
    return reply({ error: "Réglage invalide." }, 400);
  const alias = publicName(body.alias);
  if (body.alias !== null && !alias)
    return reply(
      {
        error:
          "Pour le classement, choisis un pseudo de 1 à 20 lettres ou chiffres. Espaces, tirets et apostrophes sont acceptés.",
      },
      400,
    );
  await env.DB!.prepare(visibilitySQL).bind(owner, alias).run();
  return scores(owner);
}
