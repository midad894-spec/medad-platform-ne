import {NextResponse} from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const requested = url.searchParams.get("next") || "/dashboard";
  const next = requested.startsWith("/") && !requested.startsWith("//") ? requested : "/dashboard";

  // The PKCE verifier is stored by the browser client. Complete the exchange
  // in the same browser instead of trying to read that verifier on the server.
  if (code) {
    const finish = new URL("/auth/finish", url.origin);
    finish.searchParams.set("code", code);
    finish.searchParams.set("next", next);
    return NextResponse.redirect(finish);
  }

  const finish = new URL("/auth/finish", url.origin);
  finish.searchParams.set("next", next);
  const error = url.searchParams.get("error_description") || url.searchParams.get("error");
  if (error) finish.searchParams.set("error", error);
  return NextResponse.redirect(finish);
}