import { NextResponse } from "next/server";
import {
  IMAGEKIT_PUBLIC_KEY,
  IMAGEKIT_URL_ENDPOINT,
  getImageKitServer,
} from "@/lib/imagekit";
import { requireAuth } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const imagekit = getImageKitServer();
  if (!imagekit) {
    return NextResponse.json(
      {
        error:
          "IMAGEKIT_PRIVATE_KEY is not configured. Add it to your .env.local or Vercel Environment Variables to enable signed ImageKit uploads.",
      },
      { status: 503 }
    );
  }

  try {
    const authParams = imagekit.getAuthenticationParameters();
    return NextResponse.json({
      ...authParams,
      publicKey: IMAGEKIT_PUBLIC_KEY,
      urlEndpoint: IMAGEKIT_URL_ENDPOINT,
    });
  } catch (err) {
    console.error("ImageKit auth error:", err);
    return NextResponse.json(
      { error: "Failed to generate ImageKit upload signature." },
      { status: 500 }
    );
  }
}
