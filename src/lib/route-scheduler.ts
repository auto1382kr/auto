export interface DispatchCandidate {
  orderId: string;
  customerName: string;
  addressDetail: string;
  desiredDatetime?: string;
}

export interface ScheduledStop extends DispatchCandidate {
  routeOrder: number;
  estimatedTravelMin: number;
  recommendedSlotNote: string;
}

/**
 * 초기 1인 기사 -> 다인 확장 대응 지도 동선 추천 헬퍼
 * 실제 운영 시 Kakao Mobility / Naver Directions API 거리·시간 행렬로 교체 가능
 */
export function recommendRouteInsertion(
  existingStops: ScheduledStop[],
  newStop: DispatchCandidate,
  technicianName = "김기사(1호차)"
): { technicianName: string; recommendedStops: ScheduledStop[]; summary: string } {
  const districtHint = newStop.addressDetail.split(" ").slice(0, 3).join(" ") || "방문지";
  const matchIdx = existingStops.findIndex((s) =>
    s.addressDetail.includes(newStop.addressDetail.split(" ")[1] ?? "")
  );

  const insertAt = matchIdx >= 0 ? matchIdx + 1 : existingStops.length;
  const candidateStop: ScheduledStop = {
    ...newStop,
    routeOrder: insertAt + 1,
    estimatedTravelMin: matchIdx >= 0 ? 18 : 35,
    recommendedSlotNote:
      matchIdx >= 0
        ? `인접 권역(${districtHint}) 기존 일정 뒤 중간 삽입 추천`
        : `신규 동선(${districtHint}) 말미 또는 별도 시간대 배치 추천`,
  };

  const merged = [
    ...existingStops.slice(0, insertAt),
    candidateStop,
    ...existingStops.slice(insertAt),
  ].map((item, idx) => ({
    ...item,
    routeOrder: idx + 1,
  }));

  return {
    technicianName,
    recommendedStops: merged,
    summary: `${technicianName} 동선 ${insertAt + 1}번째 위치(${candidateStop.recommendedSlotNote})로 자동 정렬되었습니다.`,
  };
}
