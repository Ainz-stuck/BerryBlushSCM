import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function redirectWithCookies(
  request: NextRequest,
  source: NextResponse,
  pathname: string
) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  const redirectRes = NextResponse.redirect(url);
  source.cookies.getAll().forEach((c) => redirectRes.cookies.set(c));
  return redirectRes;
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isServerAction =
    request.method === "POST" && request.headers.has("next-action");
  let profile: { status: string } | null = null;

  if (user && !isServerAction) {
    const { data } = await supabase
      .from("users")
      .select("status")
      .eq("id", user.id)
      .maybeSingle();
    profile = data;

    if (profile?.status === "Inactive") {
      await supabase.auth.signOut();
      if (pathname !== "/login") {
        return redirectWithCookies(request, response, "/login");
      }
      return response;
    }
  }

  if (!user && pathname !== "/login" && !isServerAction) {
    return redirectWithCookies(request, response, "/login");
  }

  if (user && pathname === "/login" && profile && profile.status !== "Inactive") {
    return redirectWithCookies(request, response, "/");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
