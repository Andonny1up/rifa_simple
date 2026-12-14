import { getContainer } from "@/infrastructure/container";
import { ok, handleApiError } from "@/presentation/http/apiResponse";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { pool } = getContainer();
    await pool.query("SELECT 1");
    return ok({ status: "ok", database: "connected" });
  } catch (error) {
    return handleApiError(error);
  }
}
