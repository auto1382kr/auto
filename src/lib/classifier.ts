import { NotifyChannel, OrderStatus, OrderType } from "./types";

/**
 * 상품명 키워드 기반 3분류 판별:
 * - '출장' 포함 -> INSTALLATION (출장 장착)
 * - '수리' 포함 -> REPAIR (수리 상품)
 * - 그 외 -> PARCEL (일반 택배)
 */
export function classifyOrderType(productName: string): OrderType {
  const normalized = productName.trim();
  if (normalized.includes("출장")) return "INSTALLATION";
  if (normalized.includes("수리")) return "REPAIR";
  return "PARCEL";
}

export function getInitialStatus(orderType: OrderType): OrderStatus {
  if (orderType === "INSTALLATION") return "WAIT_CUSTOMER_INFO";
  if (orderType === "REPAIR") return "WAIT_RETURN_TRACKING";
  return "PARCEL_READY";
}

/**
 * 010 실번호 -> 카카오톡 알림톡(ALIMTALK)
 * 050 안심번호 등 기타 -> 문자(LMS) 자동 분기
 */
export function resolveNotifyChannel(phone: string): NotifyChannel {
  const digitsOnly = phone.replace(/[^0-9]/g, "");
  if (digitsOnly.startsWith("010")) {
    return "ALIMTALK";
  }
  return "LMS";
}

export function buildDispatchMessage(params: {
  notifyChannel: NotifyChannel;
  orderType: OrderType;
  customerName: string;
  productName: string;
  customerToken: string;
  baseUrl?: string;
}): { channel: NotifyChannel; messageText: string; linkUrl: string } {
  const base = params.baseUrl ?? "https://example-admin.vercel.app";
  const linkUrl =
    params.orderType === "REPAIR"
      ? `${base}/c/repair/${params.customerToken}`
      : `${base}/c/install/${params.customerToken}`;

  if (params.orderType === "REPAIR") {
    const body = `[수리 접수 안내] ${params.customerName}님, '${params.productName}' 수리 진행을 위해 반송 주소 확인 및 택배 송장번호를 아래 링크에서 입력해 주세요.
${linkUrl}`;
    return { channel: params.notifyChannel, messageText: body, linkUrl };
  }

  const body = `[출장 장착 안내] ${params.customerName}님, '${params.productName}' 장착 일정 조율 및 차량·주소 정보(010 실연락처 포함)를 아래 링크에서 입력해 주세요.
${linkUrl}`;
  return { channel: params.notifyChannel, messageText: body, linkUrl };
}
