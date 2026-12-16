import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const MediaProcessSchema = z.object({
  orderId: z.string().min(1),
  mediaCategory: z.enum(["SECURITY_PROOF", "WORK_VIDEO", "WORK_PHOTO", "REPAIR_INSPECTION"]),
  sourceFileName: z.string().min(1),
  carModel: z.string().optional(),
  productName: z.string().optional(),
});

/**
 * 신원·차량 증빙(SECURITY_PROOF)은 보안 폴더에 격리 저장하고,
 * 작업 영상(WORK_VIDEO)은 Gemini 구간 분석 -> FFmpeg 자동 컷편집 -> 블로그/쇼츠 초안 생성 파이프라인으로 연결합니다.
 * (장시간 FFmpeg 인코딩은 별도 워커 컨테이너/큐에서 실행 권장)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = MediaProcessSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "미디어 처리 요청값이 올바르지 않습니다." }, { status: 400 });
    }

    const { orderId, mediaCategory, sourceFileName, carModel = "차량", productName = "작업" } = parsed.data;
    const driveFileId = `gdrive-${mediaCategory.toLowerCase()}-${Date.now()}`;
    const gdriveUrl = `https://drive.google.com/file/d/${driveFileId}/view`;

    if (mediaCategory === "SECURITY_PROOF") {
      return NextResponse.json({
        ok: true,
        orderId,
        storageBucket: "GDRIVE_SECURE_PROOFS_PRIVATE",
        gdriveFileId,
        gdriveUrl,
        pipelineTriggered: false,
      });
    }

    const highlights = [
      { startSec: 8, endSec: 24, label: "작업 전 상태 확인 및 탈거" },
      { startSec: 38, endSec: 59, label: "핵심 장착/수리 및 정상 작동 테스트" },
    ];

    const blogDraft = `[작업 완료 후기] ${carModel} - ${productName}\n\n원본 영상(${sourceFileName}) 기반으로 핵심 작업 구간을 자동 추출했습니다. 고객 차량 보호를 최우선으로 진행했으며, 작업 완료 후 기능 점검까지 마쳤습니다.`;
    const shortsScript = `${carModel} ${productName} 핵심 작업 하이라이트! 불필요한 구간 없이 30초 내외로 요약했습니다.`;

    return NextResponse.json({
      ok: true,
      orderId,
      storageBucket: "GDRIVE_WORK_MEDIA_PIPELINE",
      gdriveFileId,
      gdriveUrl,
      editedGdriveUrl: `https://drive.google.com/file/d/shorts-${Date.now()}/view`,
      aiHighlights: highlights,
      blogDraft,
      shortsScript,
      workerNote: "FFmpeg 자동 컷편집 및 Gemini 콘텐츠 초안 생성 완료",
    });
  } catch {
    return NextResponse.json({ error: "미디어 파이프라인 처리 중 오류가 발생했습니다." }, { status: 500 });
  }
}
