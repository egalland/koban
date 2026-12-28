import { pagesOrigin, siteOrigin } from "./addresses.ts";

type Endpoint = "game" | "scores";
type ReadUser = () => Promise<{ userId: string } | null>;

const publicMethod = (endpoint: Endpoint, method: string) =>
  method === "GET" || (endpoint === "game" && method === "POST");

export function preflight(request: Request, endpoint: Endpoint) {
  const headers = new Headers({
    Allow: "GET, POST, OPTIONS",
    Vary: "Origin, Access-Control-Request-Method, Access-Control-Request-Headers",
  });
  const method = request.headers.get("Access-Control-Request-Method");
  if (!method) return new Response(null, { status: 204, headers });
  const fields = request.headers.get("Access-Control-Request-Headers")?.toLowerCase().split(",") ?? [];
  if (
    request.headers.get("Origin") !== pagesOrigin ||
    !publicMethod(endpoint, method) ||
    fields.some((name) => name.trim() !== "content-type")
  )
    return new Response(null, { status: 403, headers });

  headers.set("Access-Control-Allow-Origin", pagesOrigin);
  headers.set("Access-Control-Allow-Methods", endpoint === "game" ? "GET, POST" : "GET");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  headers.set("Access-Control-Max-Age", "600");
  return new Response(null, { status: 204, headers });
}

// Le client Pages utilise uniquement une clé de place dans le corps JSON.
// Ne jamais consulter l’identité du compte pour une requête de cette origine.
export async function serve(
  request: Request,
  endpoint: Endpoint,
  action: (owner?: string) => Promise<Response>,
  readUser?: ReadUser,
) {
  const origin = request.headers.get("Origin");
  const fromPages = origin === pagesOrigin;
  const native =
    request.headers.get("Sec-Fetch-Site") !== "cross-site" &&
    (origin === null || origin === siteOrigin || origin === new URL(request.url).origin);
  const allowed = fromPages ? publicMethod(endpoint, request.method) : native;
  let response: Response;
  if (!allowed) {
    response = Response.json({ error: "Requête refusée." }, { status: 403 });
  } else {
    try {
      const owner = fromPages ? undefined : (await readUser?.())?.userId;
      response = await action(owner);
    } catch (error) {
      console.error("Service Kōban indisponible", endpoint, error instanceof Error ? error.name : "unknown");
      response = Response.json({ error: "Service indisponible. Réessaie dans un instant." }, { status: 503 });
    }
    if (fromPages) response.headers.set("Access-Control-Allow-Origin", pagesOrigin);
  }
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.append("Vary", "Origin");
  return response;
}
