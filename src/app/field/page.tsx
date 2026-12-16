"use client";

import React, { useState } from "react";
import { Car, KeyRound, MapPin, Phone, Plus, Upload, Wrench } from "lucide-react";
import { initialCustomers, initialOrders, initialVehicles } from "@/lib/mock-store";
import { OrderRecord, PinModeType, VehicleAsset } from "@/lib/types";

export default function FieldTechnicianPage() {
  const [orders, setOrders] = useState<OrderRecord[]>(
    initialOrders.filter((o) => o.orderType === "INSTALLATION" || o.orderType === "REPAIR")
  );
  const [vehicles, setVehicles] = useState<VehicleAsset[]>(initialVehicles);
  const [activeOrderId, setActiveOrderId] = useState<string>(initialOrders[0].id);
  const [statusMessage, setStatusMessage] = useState<string>(
    "현장 모바일 모드 준비 완료 — 도착 완료, 증빙/작업 영상 분리 업로드, 핀코드·키코드 입력을 지원합니다."
  );

  // 현장 핀코드·키코드 입력 상태
  const [pinMode, setPinMode] = useState<PinModeType>("FIXED");
  const [ecuPinCode, setEcuPinCode] = useState("749210");
  const [doorKeyCode, setDoorKeyCode] = useState("K8821");

  // 현장 수동 등록 상태
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickName, setQuickName] = useState("");
  const [quickPhone, setQuickPhone] = useState("");
  const [quickProduct, setQuickProduct] = useState("[출장] 현장 추가 요청");

  const currentOrder = orders.find((o) => o.id === activeOrderId) ?? orders[0];
  const currentCustomer = initialCustomers.find((c) => c.id === currentOrder?.customerId);
  const currentVehicle = vehicles.find((v) => v.id === currentOrder?.vehicleId);

  const updateOrderStatus = (nextStatus: OrderRecord["status"], logText: string) => {
    if (!currentOrder) return;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === currentOrder.id
          ? {
              ...o,
              status: nextStatus,
              arrivedAt: nextStatus === "ON_SITE" ? new Date().toISOString() : o.arrivedAt,
              completedAt: nextStatus === "WAIT_ADMIN_APPROVAL" ? new Date().toISOString() : o.completedAt,
            }
          : o
      )
    );
    setStatusMessage(logText);
  };

  const handleUploadMedia = async (category: "SECURITY_PROOF" | "WORK_VIDEO") => {
    if (!currentOrder) return;
    const res = await fetch("/api/media/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: currentOrder.id,
        mediaCategory: category,
        sourceFileName: category === "SECURITY_PROOF" ? "증빙_번호판_등록증.jpg" : "현장_작업원본.mp4",
        carModel: currentVehicle?.carModel ?? "차량",
        productName: currentOrder.productName,
      }),
    });
    const data = await res.json();

    setOrders((prev) =>
      prev.map((o) =>
        o.id === currentOrder.id
          ? {
              ...o,
              status: category === "SECURITY_PROOF" ? "PROOF_UPLOADED" : "WAIT_ADMIN_APPROVAL",
              media: [
                ...o.media,
                {
                  id: `med-${Date.now()}`,
                  mediaCategory: category,
                  gdriveFileId: data.gdriveFileId,
                  gdriveUrl: data.gdriveUrl,
                  aiHighlights: data.aiHighlights,
                  editedGdriveUrl: data.editedGdriveUrl,
                  blogDraft: data.blogDraft,
                  shortsScript: data.shortsScript,
                },
              ],
            }
          : o
      )
    );

    setStatusMessage(
      category === "SECURITY_PROOF"
        ? `[증빙 격리 저장] 신원·차량 증빙이 보안 폴더(${data.gdriveFileId})에 저장되었습니다.`
        : `[영상 자동 파이프라인 실행] 작업 영상 업로드 완료 -> 구간 추출·FFmpeg 컷편집·블로그 초안 생성 대기`
    );
  };

  const handleSaveSecurityCodes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentVehicle) return;
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === currentVehicle.id
          ? {
              ...v,
              pinMode,
              ecuPinCode: pinMode === "OTP" ? undefined : ecuPinCode,
              doorKeyCode,
            }
          : v
      )
    );
    setStatusMessage(
      `[차량 보안코드 저장] ${currentVehicle.carModel} PIN(${pinMode === "OTP" ? "OTP" : ecuPinCode}) / 키코드(${doorKeyCode}) 저장 완료`
    );
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickName.trim() || !quickPhone.trim()) return;
    const created: OrderRecord = {
      id: `ord-fld-${Date.now()}`,
      orderCode: `FLD-${Math.floor(1000 + Math.random() * 9000)}`,
      channel: "MANUAL",
      orderType: quickProduct.includes("수리") ? "REPAIR" : "INSTALLATION",
      isAs: false,
      status: "DISPATCHED_TODAY",
      customerId: "cust-1",
      vehicleId: "veh-1",
      productName: quickProduct,
      supplyType: "DROPSHIP",
      rawPhone: quickPhone,
      notifyChannel: quickPhone.startsWith("010") ? "ALIMTALK" : "LMS",
      customerToken: `tok-fld-${Date.now()}`,
      addressDetail: "현장 추가 접수 위치",
      createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      media: [],
    };
    setOrders((prev) => [...prev, created]);
    setActiveOrderId(created.id);
    setShowQuickAdd(false);
    setQuickName("");
    setQuickPhone("");
    setStatusMessage(`[현장 수동 등록] ${created.orderCode} 건이 금일 리스트에 추가되었습니다.`);
  };

  return (
    <div className="max-w-xl mx-auto p-4 space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-bold text-slate-900">출장·작업자 현장 모바일 화면</h1>
          <button
            onClick={() => setShowQuickAdd((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            현장 수동 등록
          </button>
        </div>
        <p className="text-xs text-slate-500">{statusMessage}</p>
      </div>

      {showQuickAdd && (
        <form
          onSubmit={handleQuickAdd}
          className="bg-white rounded-xl border border-blue-200 p-4 space-y-2.5 text-xs"
        >
          <div className="font-bold text-slate-900">현장/전화 수동 등록</div>
          <input
            required
            placeholder="고객명"
            value={quickName}
            onChange={(e) => setQuickName(e.target.value)}
            className="w-full border rounded-lg px-3 py-1.5"
          />
          <input
            required
            placeholder="연락처 (010...)"
            value={quickPhone}
            onChange={(e) => setQuickPhone(e.target.value)}
            className="w-full border rounded-lg px-3 py-1.5"
          />
          <input
            required
            value={quickProduct}
            onChange={(e) => setQuickProduct(e.target.value)}
            className="w-full border rounded-lg px-3 py-1.5"
          />
          <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white font-semibold">
            리스트에 추가
          </button>
        </form>
      )}

      {/* 금일 출동/작업 리스트 */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-500 px-1">금일 배정 리스트 (동선순)</div>
        {orders.map((o, idx) => (
          <button
            key={o.id}
            onClick={() => setActiveOrderId(o.id)}
            className={`w-full text-left p-3.5 rounded-xl border transition ${
              o.id === currentOrder?.id
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-900 border-slate-200 hover:border-slate-400"
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold">
                #{idx + 1} · {o.orderCode} ({o.orderType === "REPAIR" ? "수리" : "출장"})
              </span>
              <span className="opacity-80">{o.status}</span>
            </div>
            <div className="text-sm font-semibold mt-1">{o.productName}</div>
            <div className="text-xs opacity-80 mt-0.5 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              {o.addressDetail ?? "수리센터 입고 건"}
            </div>
          </button>
        ))}
      </div>

      {/* 선택 건 현장 액션 카드 */}
      {currentOrder && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <div className="text-xs text-slate-500">선택된 작업</div>
              <div className="text-sm font-bold text-slate-900">{currentOrder.productName}</div>
              <div className="text-xs text-slate-600 mt-0.5">
                고객: {currentCustomer?.customerName ?? "-"} ·{" "}
                {currentCustomer?.phone010 ?? currentOrder.rawPhone}
              </div>
            </div>
            <a
              href={`tel:${currentCustomer?.phone010 ?? currentOrder.rawPhone}`}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold"
            >
              <Phone className="w-3.5 h-3.5" />
              전화
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <button
              onClick={() =>
                updateOrderStatus("ON_SITE", `[도착 완료] ${currentOrder.orderCode} 현장 도착 기록 전송`)
              }
              className="py-2.5 px-3 rounded-lg bg-slate-900 text-white font-semibold"
            >
              1. 도착 완료
            </button>
            <button
              onClick={() => handleUploadMedia("SECURITY_PROOF")}
              className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-lg bg-amber-600 text-white font-semibold"
            >
              <Upload className="w-3.5 h-3.5" />
              2. 신원·차량 증빙
            </button>
            <button
              onClick={() => handleUploadMedia("WORK_VIDEO")}
              className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-lg bg-emerald-600 text-white font-semibold"
            >
              <Wrench className="w-3.5 h-3.5" />
              3. 작업영상 업로드
            </button>
          </div>

          {/* 핀코드·키코드 현장 입력 폼 */}
          <form onSubmit={handleSaveSecurityCodes} className="border-t pt-3 space-y-2.5 text-xs">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-slate-600" />
              차량 보안코드 등록·업데이트 ({currentVehicle?.carModel ?? "차량"})
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={pinMode}
                onChange={(e) => setPinMode(e.target.value as PinModeType)}
                className="border rounded-lg px-2 py-1.5"
              >
                <option value="FIXED">고정 PIN</option>
                <option value="OTP">OTP 방식</option>
                <option value="UNKNOWN">미확인</option>
              </select>
              <input
                disabled={pinMode === "OTP"}
                placeholder={pinMode === "OTP" ? "OTP(미저장)" : "핀코드"}
                value={pinMode === "OTP" ? "" : ecuPinCode}
                onChange={(e) => setEcuPinCode(e.target.value)}
                className="border rounded-lg px-2 py-1.5 disabled:bg-slate-100"
              />
              <input
                placeholder="키코드 (예: K8821)"
                value={doorKeyCode}
                onChange={(e) => setDoorKeyCode(e.target.value)}
                className="border rounded-lg px-2 py-1.5"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-slate-800 text-white font-semibold flex items-center justify-center gap-1.5"
            >
              <Car className="w-3.5 h-3.5" />
              핀코드·키코드 저장
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
