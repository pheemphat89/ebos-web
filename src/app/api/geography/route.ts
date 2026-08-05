import { NextResponse, type NextRequest } from "next/server";
import { listDistricts, listProvinces, listSubdistricts } from "@/features/geography/services/geography";

/**
 * One level of the address cascade per request.
 *
 *   /api/geography                                  -> provinces
 *   /api/geography?province=เชียงใหม่                 -> districts
 *   /api/geography?province=เชียงใหม่&district=หางดง   -> subdistricts + postcodes
 *
 * Splitting it this way is what keeps the 600 KB dataset on the server.
 * The largest single response is Bangkok's subdistrict list, a few
 * kilobytes; loading the whole tree up front would be a hundred times
 * that for a form most users fill in once.
 *
 * Reference data with no personal or commercial content, so it is not
 * behind the session check — but it is immutable, so it is cached hard.
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const province = params.get("province");
  const district = params.get("district");

  const body =
    province && district
      ? listSubdistricts(province, district)
      : province
        ? listDistricts(province)
        : listProvinces();

  return NextResponse.json(body, {
    headers: {
      // Thai administrative boundaries change on the order of once a
      // decade, and a redeploy invalidates this anyway.
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
