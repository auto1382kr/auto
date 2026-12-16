import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildDispatchMessage, classifyOrderType, getInitialStatus, resolveNotifyChannel } from "@/lib/classifier";

const ClassifySchema = z.object({
  productName: z.string().min(1),
  customerName: z.string().min(1),
  phone: z.string().min(5),
  customerToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ClassifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "입력값이 올바르지 않습니다.", details: parsed.error.flatten() }, { status: 400 });
    }

    const { productName, customerName, phone } = parsed.data;
    const orderType = classifyOrderType(productName);
    const status = getInitialStatus(orderType);
    const notifyChannel = resolveNotifyChannel(phone);
    const token = parsed.data.customerToken ?? `tok-${Date.now()}`;

    const messagePreview =
      orderType === "INSTALLATION" || orderType === "REPAIR"
        ? buildDispatchMessage({
            notifyChannel,
            orderType,
            customerName,
            productName,
            customerToken: token,
          })
        : null;

    return NextResponse.json({
      orderType,
      status,
      notifyChannel,
      customerToken: token,
      messagePreview,
    });
  } catch {
    return NextResponse.json({ error: "분류 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
