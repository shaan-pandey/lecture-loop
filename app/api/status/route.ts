import { NextResponse } from "next/server";
import { providerStatus } from "@/lib/ai/providers";

export const dynamic = "force-dynamic";

// Tells the UI which keyed features are available, without exposing any key.
export function GET() {
  return NextResponse.json(providerStatus());
}
