import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deductInventoryOnCompletion } from "@/lib/inventory";
import { initialInventory } from "@/lib/mock-store";

const CompleteSchema = z.object({
  orderId: z.string().min(1),
  orderCode: z.string().min(1),
  channel: z.string().min(1),
  sku: z.string().optional(),
  hasSecurityProof: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CompleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "완료 처리 요청값이 올바르지 않습니다." }, { status: 400 });
    }

    const { orderId, orderCode, channel, sku, hasSecurityProof } = parsed.data;
    if (!hasSecurityProof) {
      return NextResponse.json(
        { error: "보안 증빙(번호판/차량등록증/신분증) 업로드 확인 후 완료 승인할 수 있습니다." },
        { status: 400 }
      );
    }

    const inventoryResult = deductInventoryOnCompletion(initialInventory, sku, 1);

    // 실제 운영 환경에서는 channel(SMARTSTORE, COUPANG, CAFE24)별 배송/구매 완료 API를 호출합니다.
    const platformSyncResult = {
      platform: channel,
      orderCode,
      syncedStatus: "DELIVERED_OR_COMPLETED",
      syncedAt: new Date().toISOString(),
    };

    return NextResponse.json({
      ok: true,
      orderId,
      newStatus: "COMPLETED",
      platformSyncResult,
      inventoryLogs: inventoryResult.logs,
    });
  } catch {
    return NextResponse.json({ error: "완료 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
