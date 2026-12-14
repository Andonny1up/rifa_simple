import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DomainError } from "@/domain/errors/DomainError";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof DomainError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    const first = error.errors[0];
    return NextResponse.json(
      { error: first?.message || "Datos inválidos", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  console.error("[API ERROR]", error);
  return NextResponse.json(
    { error: "Error interno del servidor", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}
