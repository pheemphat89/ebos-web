import { getDashboardData } from "@/features/dashboard/services/dashboard.service";
import { requireGroup } from "@/lib/session";

export async function GET(request: Request) {
  try {
    // Verify user has access
    await requireGroup("overview");

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const fromDate = searchParams.get("from") || undefined;
    const toDate = searchParams.get("to") || undefined;

    // Fetch dashboard data
    const data = await getDashboardData(fromDate, toDate);

    return Response.json(data);
  } catch (error) {
    console.error("Dashboard API error:", error);
    return Response.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
