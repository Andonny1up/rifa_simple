import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || undefined;
    const { useCases } = getContainer();
    const result = await useCases.publicLookupTickets.execute(slug, q);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
