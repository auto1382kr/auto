"use client";

import React, { useMemo, useState } from "react";
import {
  Car,
  CheckCircle2,
  FileSpreadsheet,
  KeyRound,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  Video,
  Wrench,
} from "lucide-react";
import { classifyOrderType, getInitialStatus, resolveNotifyChannel } from "@/lib/classifier";
import { deductInventoryOnCompletion } from "@/lib/inventory";
import {
  initialCustomers,
  initialInventory,
  initialOrders,
  initialVehicles,
} from "@/lib/mock-store";
import { recommendRouteInsertion } from "@/lib/route-scheduler";
import {
  AsBillingType,
  ChannelType,
  CustomerRecord,
  InventoryItem,
  OrderRecord,
  OrderStatus,
  OrderType,
  SupplyType,
  VehicleAsset,
} from "@/lib/types";

type AdminTab =
  | "ALL"
  | "PARCEL"
  | "INSTALLATION"
  | "REPAIR"
  | "INVENTORY"
  | "SECURITY_CODES"
  | "CONTENT_REVIEW";

const STATUS_LABELS: Record<OrderStatus, string> = {
  NEW_ORDER: "신규접수",
  PARCEL_READY: "택배 출고대기",
  PARCEL_SHIPPED: "택배 발송완료",
  WAIT_CUSTOMER_INFO: "고객정보 입력대기",
  WAIT_DISPATCH: "배정대기",
  DISPATCHED_TODAY: "금일출동",
  ON_SITE: "현장도착",
  PROOF_UPLOADED: "증빙완료",
  WORK_IN_PROGRESS: "작업중",
  WAIT_ADMIN_APPROVAL: "완료승인대기",
  WAIT_RETURN_TRACKING: "반송송장 대기",
  RETURN_IN_TRANSIT: "회수중",
  RETURN_RECEIVED: "회수완료",
  INSPECTION_NEGOTIATION: "검수·협의중",
  REPAIR_IN_PROGRESS: "수리작업중",
  REPAIR_SHIPPED: "수리발송완료",
  CANCELLED_RETURNED: "반송/취소",
  COMPLETED: "최종완료(API전송)",
};

export default function AdminScoreboardPage() {
  const [customers, setCustomers] = useState<CustomerRecord[]>(initialCustomers);
  const [vehicles, setVehicles] = useState<VehicleAsset[]>(initialVehicles);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory);

  const [activeTab, setActiveTab] = useState<AdminTab>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [toastLog, setToastLog] = useState<string>(
    "준비 완료 — 스마트스토어·쿠팡 윙 API 동기화 및 엑셀 업로드를 지원합니다."
  );

  // 수동 고객/주문 등록 모달 상태
  const [showManualOrderModal, setShowManualOrderModal] = useState(false);
  const [manualCustomerName, setManualCustomerName] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualChannel, setManualChannel] = useState<ChannelType>("MANUAL");
  const [manualProductName, setManualProductName] = useState("[출장] ");
  const [manualSku, setManualSku] = useState("DS-101");
  const [manualSupplyType, setManualSupplyType] = useState<SupplyType>("DROPSHIP");
  const [manualCarModel, setManualCarModel] = useState("");
  const [manualPlateNumber, setManualPlateNumber] = useState("");
  const [manualAddress, setManualAddress] = useState("");

  // AS 접수 등록 모달 상태
  const [showAsModal, setShowAsModal] = useState(false);
  const [selectedCustomerIdForAs, setSelectedCustomerIdForAs] = useState(initialCustomers[0].id);
  const [asBilling, setAsBilling] = useState<AsBillingType>("FREE");
  const [asFee, setAsFee] = useState<number>(0);
  const [asMethod, setAsMethod] = useState<"INSTALLATION" | "REPAIR">("INSTALLATION");
  const [asProductNote, setAsProductNote] = useState("장착 부위 재점검");

  // 입고 등록 폼 상태
  const [restockSku, setRestockSku] = useState("COMP-HAR-02");
  const [restockQty, setRestockQty] = useState<number>(10);

  // 보안코드 검색 및 수정 상태
  const [vehicleQuery, setVehicleQuery] = useState("");
  const [selectedOrderForReview, setSelectedOrderForReview] = useState<OrderRecord | null>(
    initialOrders.find((o) => o.status === "WAIT_ADMIN_APPROVAL") ?? null
  );

  const kpis = useMemo(() => {
    const lowStockCount = inventory.filter(
      (i) => i.supplyType !== "DROPSHIP" && i.stockQty <= i.safetyStockQty
    ).length;
    return {
      total: orders.length,
      parcelReady: orders.filter((o) => o.orderType === "PARCEL" && o.status === "PARCEL_READY").length,
      installWaiting: orders.filter(
        (o) => o.orderType === "INSTALLATION" && ["WAIT_CUSTOMER_INFO", "WAIT_DISPATCH"].includes(o.status)
      ).length,
      repairActive: orders.filter(
        (o) => o.orderType === "REPAIR" && o.status !== "COMPLETED" && o.status !== "CANCELLED_RETURNED"
      ).length,
      approvalPending: orders.filter((o) => o.status === "WAIT_ADMIN_APPROVAL").length,
      lowStockCount,
    };
  }, [orders, inventory]);

  const handleApiSyncMock = () => {
    const sampleCode = `API-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      orderCode: sampleCode,
      channel: "SMARTSTORE",
      orderType: "INSTALLATION",
      isAs: false,
      status: "WAIT_CUSTOMER_INFO",
      customerId: "cust-2",
      vehicleId: "veh-2",
      productName: "[출장] API 동기화 테스트 장착 상품",
      sku: "COMP-MOD-01",
      supplyType: "STOCKED",
      rawPhone: "0507-5555-1234",
      notifyChannel: "LMS",
      customerToken: `tok-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      media: [],
    };
    setOrders((prev) => [newOrder, ...prev]);
    setToastLog(
      `[API 동기화] ${sampleCode} 수집 완료 -> '출장' 분류 및 050 안심번호 감지 -> 문자(LMS) 발송 큐 등록`
    );
  };

  const handleExcelUploadMock = () => {
    const sampleRows = [
      {
        orderCode: `EX-${Math.floor(1000 + Math.random() * 9000)}`,
        channel: "COUPANG" as ChannelType,
        productName: "[출장] 전동트렁크 시공",
        customerName: "최유진",
        phone: "010-9911-2233",
      },
      {
        orderCode: `EX-${Math.floor(1000 + Math.random() * 9000)}`,
        channel: "SMARTSTORE" as ChannelType,
        productName: "[수리] 헤드라이트 모듈 수리",
        customerName: "정우성",
        phone: "0507-3344-8899",
      },
    ];

    const created: OrderRecord[] = sampleRows.map((row, idx) => {
      const orderType = classifyOrderType(row.productName);
      const notifyChannel = resolveNotifyChannel(row.phone);
      const custId = `cust-ex-${Date.now()}-${idx}`;
      setCustomers((prev) => [
        ...prev,
        {
          id: custId,
          customerName: row.customerName,
          phone010: notifyChannel === "ALIMTALK" ? row.phone : undefined,
          phone050: notifyChannel === "LMS" ? row.phone : undefined,
        },
      ]);
      return {
        id: `ord-ex-${Date.now()}-${idx}`,
        orderCode: row.orderCode,
        channel: row.channel,
        orderType,
        isAs: false,
        status: getInitialStatus(orderType),
        customerId: custId,
        productName: row.productName,
        sku: "DS-101",
        supplyType: "DROPSHIP",
        rawPhone: row.phone,
        notifyChannel,
        customerToken: `tok-ex-${Date.now()}-${idx}`,
        createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        media: [],
      };
    });

    setOrders((prev) => [...created, ...prev]);
    setToastLog(
      `[엑셀 일괄 업로드] ${created.length}건 파싱 완료 — 010은 알림톡, 050은 문자(LMS)로 자동 분기 발송되었습니다.`
    );
  };

  const handleCreateManualOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCustomerName.trim() || !manualPhone.trim() || !manualProductName.trim()) return;

    const custId = `cust-man-${Date.now()}`;
    const vehId = `veh-man-${Date.now()}`;
    const notifyChannel = resolveNotifyChannel(manualPhone);
    const orderType = classifyOrderType(manualProductName);

    const newCust: CustomerRecord = {
      id: custId,
      customerName: manualCustomerName.trim(),
      phone010: notifyChannel === "ALIMTALK" ? manualPhone.trim() : undefined,
      phone050: notifyChannel === "LMS" ? manualPhone.trim() : undefined,
      memo: "수동 등록 고객",
    };

    const newVeh: VehicleAsset = {
      id: vehId,
      customerId: custId,
      carModel: manualCarModel.trim() || "미입력 차종",
      plateNumber: manualPlateNumber.trim() || undefined,
      pinMode: "UNKNOWN",
    };

    const newOrder: OrderRecord = {
      id: `ord-man-${Date.now()}`,
      orderCode: `MAN-${Math.floor(1000 + Math.random() * 9000)}`,
      channel: manualChannel,
      orderType,
      isAs: false,
      status: manualAddress.trim() && orderType === "INSTALLATION" ? "WAIT_DISPATCH" : getInitialStatus(orderType),
      customerId: custId,
      vehicleId: vehId,
      productName: manualProductName.trim(),
      sku: manualSku,
      supplyType: manualSupplyType,
      rawPhone: manualPhone.trim(),
      notifyChannel,
      customerToken: `tok-man-${Date.now()}`,
      addressDetail: manualAddress.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      media: [],
    };

    setCustomers((prev) => [newCust, ...prev]);
    setVehicles((prev) => [newVeh, ...prev]);
    setOrders((prev) => [newOrder, ...prev]);
    setShowManualOrderModal(false);
    setManualCustomerName("");
    setManualPhone("");
    setManualCarModel("");
    setManualPlateNumber("");
    setManualAddress("");
    setToastLog(`[수동 등록 완료] ${newOrder.orderCode} (${newCust.customerName}) 주문이 등록되었습니다.`);
  };

  const handleCreateAsOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === selectedCustomerIdForAs);
    const veh = vehicles.find((v) => v.customerId === selectedCustomerIdForAs);
    if (!cust) return;

    const orderType: OrderType = asMethod;
    const prefix = asMethod === "INSTALLATION" ? "[출장AS]" : "[회수AS]";
    const newAs: OrderRecord = {
      id: `ord-as-${Date.now()}`,
      orderCode: `AS-${Math.floor(1000 + Math.random() * 9000)}`,
      channel: "MANUAL",
      orderType,
      isAs: true,
      asBilling,
      asFee: asBilling === "PAID" ? asFee : 0,
      status: asMethod === "INSTALLATION" ? "WAIT_DISPATCH" : "WAIT_RETURN_TRACKING",
      customerId: cust.id,
      vehicleId: veh?.id,
      productName: `${prefix} ${asProductNote.trim() || "사후서비스"}`,
      supplyType: "DROPSHIP",
      rawPhone: cust.phone010 ?? cust.phone050 ?? "010-0000-0000",
      notifyChannel: resolveNotifyChannel(cust.phone010 ?? cust.phone050 ?? ""),
      customerToken: `tok-as-${Date.now()}`,
      addressDetail: "기존 고객 등록 주소",
      createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      media: [],
    };

    setOrders((prev) => [newAs, ...prev]);
    setShowAsModal(false);
    setToastLog(
      `[AS 접수 등록] ${cust.customerName}님 ${prefix} (${asBilling === "FREE" ? "무상" : `유상 ${asFee.toLocaleString()}원`}) -> ${
        asMethod === "INSTALLATION" ? "출장 장착 프로세스" : "수리 프로세스"
      }로 연결되었습니다.`
    );
  };

  const handleAutoAssignRoute = (order: OrderRecord) => {
    const existingStops = orders
      .filter((o) => o.orderType === "INSTALLATION" && o.assignedTechnician && o.id !== order.id)
      .map((o, idx) => ({
        orderId: o.id,
        customerName: customers.find((c) => c.id === o.customerId)?.customerName ?? "고객",
        addressDetail: o.addressDetail ?? "서울 강동구",
        desiredDatetime: o.desiredDatetime,
        routeOrder: idx + 1,
        estimatedTravelMin: 20,
        recommendedSlotNote: "기존 일정",
      }));

    const rec = recommendRouteInsertion(existingStops, {
      orderId: order.id,
      customerName: customers.find((c) => c.id === order.customerId)?.customerName ?? "고객",
      addressDetail: order.addressDetail ?? "서울특별시 강동구 천호동",
      desiredDatetime: order.desiredDatetime,
    });

    setOrders((prev) =>
      prev.map((o) => {
        const matched = rec.recommendedStops.find((s) => s.orderId === o.id);
        if (o.id === order.id) {
          return {
            ...o,
            assignedTechnician: rec.technicianName,
            routeOrder: matched?.routeOrder ?? 1,
            status: "DISPATCHED_TODAY",
          };
        }
        if (matched) {
          return { ...o, routeOrder: matched.routeOrder };
        }
        return o;
      })
    );
    setToastLog(`[동선 배정 완료] ${rec.summary}`);
  };

  const handleApproveCompletion = async (order: OrderRecord) => {
    const res = await fetch("/api/orders/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: order.id,
        orderCode: order.orderCode,
        channel: order.channel,
        sku: order.sku,
        hasSecurityProof: true,
      }),
    });
    const data = await res.json();

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? { ...o, status: "COMPLETED", platformSyncedAt: new Date().toISOString().slice(0, 16) }
          : o
      )
    );

    const invRes = deductInventoryOnCompletion(inventory, order.sku, 1);
    setInventory(invRes.updatedItems);
    setSelectedOrderForReview(null);
    setToastLog(
      `[최종 완료 승인] ${order.orderCode} (${order.channel}) 완료 처리 완료 | ${
        (data.inventoryLogs ?? invRes.logs).join(" / ") || "재고 변동 없음"
      }`
    );
  };

  const handleRestock = (e: React.FormEvent) => {
    e.preventDefault();
    if (restockQty <= 0) return;
    setInventory((prev) =>
      prev.map((item) =>
        item.sku === restockSku ? { ...item, stockQty: item.stockQty + restockQty } : item
      )
    );
    setToastLog(`[입고 등록] ${restockSku} 품목 +${restockQty}개 입고 반영 완료`);
  };

  const handleUpdateSecurityCode = (
    vehicleId: string,
    patch: Partial<Pick<VehicleAsset, "pinMode" | "ecuPinCode" | "doorKeyCode">>
  ) => {
    setVehicles((prev) => prev.map((v) => (v.id === vehicleId ? { ...v, ...patch } : v)));
    setToastLog(`[보안코드 저장] 차량 보안코드(핀코드/키코드) 자산이 업데이트되었습니다.`);
  };

  const filteredOrders = orders.filter((o) => {
    if (activeTab === "PARCEL" && o.orderType !== "PARCEL") return false;
    if (activeTab === "INSTALLATION" && o.orderType !== "INSTALLATION") return false;
    if (activeTab === "REPAIR" && o.orderType !== "REPAIR") return false;
    if (activeTab === "CONTENT_REVIEW" && o.media.length === 0 && o.status !== "WAIT_ADMIN_APPROVAL") {
      return false;
    }
    if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
    return true;
  });

  const filteredVehicles = vehicles.filter((v) => {
    const cust = customers.find((c) => c.id === v.customerId);
    const q = vehicleQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (v.plateNumber ?? "").toLowerCase().includes(q) ||
      (v.vin17 ?? "").toLowerCase().includes(q) ||
      (v.carModel ?? "").toLowerCase().includes(q) ||
      (cust?.customerName ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* 상단 액션 바 */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">관리자 통합 스코어보드</h1>
          <p className="text-xs text-slate-500 mt-0.5">{toastLog}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleApiSyncMock}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            API 실시간 동기화
          </button>
          <button
            onClick={handleExcelUploadMock}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            엑셀 주문 일괄 업로드
          </button>
          <button
            onClick={() => setShowManualOrderModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
          >
            <Plus className="w-3.5 h-3.5" />
            수동 고객·주문 등록
          </button>
          <button
            onClick={() => setShowAsModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700"
          >
            <Wrench className="w-3.5 h-3.5" />
            AS 접수 등록
          </button>
        </div>
      </div>

      {/* 상단 KPI 요약 카드 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          onClick={() => {
            setActiveTab("ALL");
            setStatusFilter("ALL");
          }}
          className="bg-white p-3.5 rounded-xl border border-slate-200 text-left hover:border-slate-400"
        >
          <div className="text-xs text-slate-500">전체 주문</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{kpis.total}건</div>
        </button>
        <button
          onClick={() => {
            setActiveTab("PARCEL");
            setStatusFilter("PARCEL_READY");
          }}
          className="bg-white p-3.5 rounded-xl border border-slate-200 text-left hover:border-slate-400"
        >
          <div className="text-xs text-slate-500">일반 택배 출고대기</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{kpis.parcelReady}건</div>
        </button>
        <button
          onClick={() => {
            setActiveTab("INSTALLATION");
            setStatusFilter("ALL");
          }}
          className="bg-white p-3.5 rounded-xl border border-slate-200 text-left hover:border-slate-400"
        >
          <div className="text-xs text-slate-500">출장 정보·배정대기</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{kpis.installWaiting}건</div>
        </button>
        <button
          onClick={() => {
            setActiveTab("REPAIR");
            setStatusFilter("ALL");
          }}
          className="bg-white p-3.5 rounded-xl border border-slate-200 text-left hover:border-slate-400"
        >
          <div className="text-xs text-slate-500">수리 진행중</div>
          <div className="text-2xl font-bold text-purple-600 mt-1">{kpis.repairActive}건</div>
        </button>
        <button
          onClick={() => {
            setActiveTab("CONTENT_REVIEW");
            setStatusFilter("ALL");
          }}
          className="bg-white p-3.5 rounded-xl border border-slate-200 text-left hover:border-slate-400"
        >
          <div className="text-xs text-slate-500">완료승인·콘텐츠검수</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{kpis.approvalPending}건</div>
        </button>
        <button
          onClick={() => setActiveTab("INVENTORY")}
          className="bg-white p-3.5 rounded-xl border border-slate-200 text-left hover:border-slate-400"
        >
          <div className="text-xs text-slate-500">재고 부족 알림</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{kpis.lowStockCount}개</div>
        </button>
      </div>

      {/* 메인 탭 */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {(
          [
            ["ALL", "전체 주문"],
            ["INSTALLATION", "출장 장착"],
            ["REPAIR", "수리 상품"],
            ["PARCEL", "일반 택배"],
            ["INVENTORY", "재고·패키지 관리"],
            ["SECURITY_CODES", "차량 보안코드(핀·키코드)"],
            ["CONTENT_REVIEW", "영상·블로그·완료승인"],
          ] as [AdminTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => {
              setActiveTab(key);
              setStatusFilter("ALL");
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === key
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 탭 1: 재고·패키지 관리 */}
      {activeTab === "INVENTORY" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <Package className="w-4 h-4 text-slate-700" />
                드랍쉽 vs 자사재고/패키지 구성품 차감 현황
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                패키지 상품 출고 시 연결된 구성품 재고가 자동으로 차감되며, 드랍쉽 상품은 재고 차감에서 제외됩니다.
              </p>
            </div>
            <form onSubmit={handleRestock} className="flex items-center gap-2">
              <select
                value={restockSku}
                onChange={(e) => setRestockSku(e.target.value)}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              >
                {inventory
                  .filter((i) => i.supplyType !== "DROPSHIP")
                  .map((i) => (
                    <option key={i.sku} value={i.sku}>
                      {i.sku} - {i.name} (현재 {i.stockQty}개)
                    </option>
                  ))}
              </select>
              <input
                type="number"
                min={1}
                value={restockQty}
                onChange={(e) => setRestockQty(Number(e.target.value))}
                className="w-20 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium"
              >
                입고 등록
              </button>
            </form>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 px-3">SKU</th>
                  <th className="py-2 px-3">품목명</th>
                  <th className="py-2 px-3">공급유형</th>
                  <th className="py-2 px-3">현재고</th>
                  <th className="py-2 px-3">안전재고</th>
                  <th className="py-2 px-3">패키지 구성품 규칙</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((item) => {
                  const isLow = item.supplyType !== "DROPSHIP" && item.stockQty <= item.safetyStockQty;
                  return (
                    <tr key={item.sku} className="border-b border-slate-100">
                      <td className="py-2.5 px-3 font-mono">{item.sku}</td>
                      <td className="py-2.5 px-3 font-medium">{item.name}</td>
                      <td className="py-2.5 px-3">{item.supplyType}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            isLow ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          {item.stockQty}개
                        </span>
                      </td>
                      <td className="py-2.5 px-3">{item.safetyStockQty}개</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {item.components
                          ? item.components.map((c) => `${c.componentSku} x${c.qtyPerPackage}`).join(", ")
                          : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 탭 2: 차량 보안코드 (핀코드 / 키코드) */}
      {activeTab === "SECURITY_CODES" && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-slate-700" />
                차량 보안코드(ECU 핀코드·도어 키코드) 자산 이력
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                기존 차량 고정 PIN코드 및 OTP 구분, 도어 키 실린더 Key Code를 영구 저장하여 향후 고객 안내 및 추가 작업에 재활용합니다.
              </p>
            </div>
            <input
              type="text"
              placeholder="차량번호, 차대번호, 고객명 검색..."
              value={vehicleQuery}
              onChange={(e) => setVehicleQuery(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-64"
            />
          </div>

          <div className="space-y-3">
            {filteredVehicles.map((v) => {
              const cust = customers.find((c) => c.id === v.customerId);
              return (
                <div
                  key={v.id}
                  className="border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-center text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {cust?.customerName ?? "고객"} ({cust?.phone010 ?? cust?.phone050 ?? "-"})
                    </div>
                    <div className="text-slate-600 mt-0.5">
                      {v.carModel} ({v.modelYear ?? "-"}) · {v.plateNumber ?? "번호미입력"}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">VIN: {v.vin17 ?? "-"}</div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">핀코드 방식</label>
                    <select
                      value={v.pinMode}
                      onChange={(e) =>
                        handleUpdateSecurityCode(v.id, {
                          pinMode: e.target.value as VehicleAsset["pinMode"],
                        })
                      }
                      className="border border-slate-300 rounded px-2 py-1 w-full"
                    >
                      <option value="FIXED">고정 핀코드</option>
                      <option value="OTP">최신 OTP 방식</option>
                      <option value="UNKNOWN">미확인</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">ECU 핀코드 (고정시)</label>
                    <input
                      type="text"
                      disabled={v.pinMode === "OTP"}
                      placeholder={v.pinMode === "OTP" ? "OTP 방식(미저장)" : "핀코드 입력"}
                      value={v.pinMode === "OTP" ? "" : v.ecuPinCode ?? ""}
                      onChange={(e) =>
                        setVehicles((prev) =>
                          prev.map((item) =>
                            item.id === v.id ? { ...item, ecuPinCode: e.target.value } : item
                          )
                        )
                      }
                      className="border border-slate-300 rounded px-2 py-1 w-full disabled:bg-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">도어 키코드 (Key Code)</label>
                    <input
                      type="text"
                      placeholder="예: K8821"
                      value={v.doorKeyCode ?? ""}
                      onChange={(e) =>
                        setVehicles((prev) =>
                          prev.map((item) =>
                            item.id === v.id ? { ...item, doorKeyCode: e.target.value } : item
                          )
                        )
                      }
                      className="border border-slate-300 rounded px-2 py-1 w-full"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={() =>
                        handleUpdateSecurityCode(v.id, {
                          pinMode: v.pinMode,
                          ecuPinCode: v.ecuPinCode,
                          doorKeyCode: v.doorKeyCode,
                        })
                      }
                      className="px-3 py-1.5 rounded bg-slate-900 text-white font-medium hover:bg-slate-800"
                    >
                      코드 저장
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 주문/콘텐츠 검수 리스트 */}
      {activeTab !== "INVENTORY" && activeTab !== "SECURITY_CODES" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-3">주문번호 / 채널</th>
                  <th className="py-3 px-3">유형 / AS여부</th>
                  <th className="py-3 px-3">고객 · 연락처(알림/LMS)</th>
                  <th className="py-3 px-3">상품명 / 공급유형</th>
                  <th className="py-3 px-3">상태</th>
                  <th className="py-3 px-3 text-right">관리 액션</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((o) => {
                  const cust = customers.find((c) => c.id === o.customerId);
                  return (
                    <tr key={o.id} className="border-b border-slate-100 hover:bg-slate-50/60">
                      <td className="py-3 px-3">
                        <div className="font-mono font-semibold text-slate-900">{o.orderCode}</div>
                        <div className="text-[11px] text-slate-500">{o.channel}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold">
                            {o.orderType === "INSTALLATION"
                              ? "출장장착"
                              : o.orderType === "REPAIR"
                              ? "수리"
                              : "택배"}
                          </span>
                          {o.isAs && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                              {o.orderType === "INSTALLATION" ? "출장AS" : "회수AS"}·
                              {o.asBilling === "FREE" ? "무상" : `유상(${(o.asFee ?? 0).toLocaleString()}원)`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">{cust?.customerName ?? "고객"}</div>
                        <div className="text-[11px] text-slate-600">
                          {cust?.phone010 ?? o.rawPhone}{" "}
                          <span
                            className={`ml-1 px-1.5 py-0.2 rounded text-[10px] font-semibold ${
                              o.notifyChannel === "ALIMTALK"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-indigo-100 text-indigo-800"
                            }`}
                          >
                            {o.notifyChannel === "ALIMTALK" ? "알림톡" : "문자LMS"}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">{o.productName}</div>
                        <div className="text-[11px] text-slate-500">
                          공급: {o.supplyType} {o.sku ? `(${o.sku})` : ""}
                          {o.assignedTechnician ? ` · 배정: ${o.assignedTechnician} (#${o.routeOrder})` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-1 rounded-md bg-blue-50 text-blue-700 font-semibold">
                          {STATUS_LABELS[o.status]}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right space-x-1.5">
                        {o.orderType === "INSTALLATION" && o.status === "WAIT_DISPATCH" && (
                          <button
                            onClick={() => handleAutoAssignRoute(o)}
                            className="px-2.5 py-1 rounded bg-blue-600 text-white font-medium hover:bg-blue-700"
                          >
                            지도동선 배정
                          </button>
                        )}
                        {(o.status === "WAIT_ADMIN_APPROVAL" || o.media.length > 0) && (
                          <button
                            onClick={() => setSelectedOrderForReview(o)}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white font-medium hover:bg-emerald-700"
                          >
                            영상·완료승인
                          </button>
                        )}
                        {o.status !== "COMPLETED" && o.status !== "WAIT_ADMIN_APPROVAL" && (
                          <button
                            onClick={() => handleApproveCompletion(o)}
                            className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-100"
                          >
                            완료처리
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 영상·콘텐츠 검수 & 최종 완료 승인 모달 */}
      {selectedOrderForReview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Video className="w-4 h-4 text-emerald-600" />
                증빙·자동편집 영상·블로그 초안 검수 ({selectedOrderForReview.orderCode})
              </h3>
              <button
                onClick={() => setSelectedOrderForReview(null)}
                className="text-xs text-slate-500 hover:text-slate-900"
              >
                닫기
              </button>
            </div>

            {selectedOrderForReview.media.map((m) => (
              <div key={m.id} className="border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {m.mediaCategory === "SECURITY_PROOF"
                      ? "신원·차량 보안 증빙 (격리 보관)"
                      : "작업 영상 & AI 자동 파이프라인 결과"}
                  </span>
                  <a
                    href={m.gdriveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 underline"
                  >
                    Google Drive 원본 열기
                  </a>
                </div>
                {m.aiHighlights && (
                  <div className="bg-slate-50 p-2.5 rounded">
                    <div className="font-semibold text-slate-700 mb-1">추출된 핵심 구간 타임스탬프</div>
                    {m.aiHighlights.map((h, i) => (
                      <div key={i} className="text-slate-600">
                        • {h.startSec}초 ~ {h.endSec}초: {h.label}
                      </div>
                    ))}
                  </div>
                )}
                {m.blogDraft && (
                  <div className="bg-emerald-50/60 p-3 rounded border border-emerald-100 whitespace-pre-line text-slate-700">
                    <div className="font-semibold text-emerald-800 mb-1">자동 생성 블로그 후기 초안</div>
                    {m.blogDraft}
                  </div>
                )}
              </div>
            ))}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedOrderForReview(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs"
              >
                취소
              </button>
              <button
                onClick={() => handleApproveCompletion(selectedOrderForReview)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                <CheckCircle2 className="w-4 h-4" />
                최종 완료 승인 및 플랫폼 전송
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 수동 고객·주문 등록 모달 */}
      {showManualOrderModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateManualOrder}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3 text-xs"
          >
            <h3 className="text-base font-bold text-slate-900">수동 고객·주문 등록 (전화 구매/요청)</h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">고객명 *</label>
                <input
                  required
                  value={manualCustomerName}
                  onChange={(e) => setManualCustomerName(e.target.value)}
                  className="w-full border rounded-lg px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">연락처 (010 / 050) *</label>
                <input
                  required
                  placeholder="010-0000-0000"
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  className="w-full border rounded-lg px-2.5 py-1.5"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">유입 채널</label>
                <select
                  value={manualChannel}
                  onChange={(e) => setManualChannel(e.target.value as ChannelType)}
                  className="w-full border rounded-lg px-2.5 py-1.5"
                >
                  <option value="MANUAL">수동/전화접수</option>
                  <option value="SMARTSTORE">스마트스토어</option>
                  <option value="COUPANG">쿠팡 윙</option>
                  <option value="CAFE24">카페24</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-600 mb-1">공급 유형</label>
                <select
                  value={manualSupplyType}
                  onChange={(e) => setManualSupplyType(e.target.value as SupplyType)}
                  className="w-full border rounded-lg px-2.5 py-1.5"
                >
                  <option value="DROPSHIP">드랍쉽(위탁)</option>
                  <option value="STOCKED">자사보유재고</option>
                  <option value="PACKAGE">패키지상품</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">
                상품명 * (출장/수리 키워드 자동 분류)
              </label>
              <input
                required
                value={manualProductName}
                onChange={(e) => setManualProductName(e.target.value)}
                className="w-full border rounded-lg px-2.5 py-1.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">차종</label>
                <input
                  value={manualCarModel}
                  onChange={(e) => setManualCarModel(e.target.value)}
                  className="w-full border rounded-lg px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">차량번호</label>
                <input
                  value={manualPlateNumber}
                  onChange={(e) => setManualPlateNumber(e.target.value)}
                  className="w-full border rounded-lg px-2.5 py-1.5"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-600 mb-1">방문/배송 주소</label>
              <input
                value={manualAddress}
                onChange={(e) => setManualAddress(e.target.value)}
                className="w-full border rounded-lg px-2.5 py-1.5"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowManualOrderModal(false)}
                className="px-3 py-1.5 rounded-lg border"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-semibold"
              >
                등록 저장
              </button>
            </div>
          </form>
        </div>
      )}

      {/* AS 접수 등록 모달 */}
      {showAsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateAsOrder}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 text-xs"
          >
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              AS(사후서비스) 접수 등록
            </h3>
            <div>
              <label className="block text-slate-600 mb-1">기존 고객 선택</label>
              <select
                value={selectedCustomerIdForAs}
                onChange={(e) => setSelectedCustomerIdForAs(e.target.value)}
                className="w-full border rounded-lg px-2.5 py-1.5"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.customerName} ({c.phone010 ?? c.phone050 ?? "연락처없음"})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">AS 진행 방식</label>
                <select
                  value={asMethod}
                  onChange={(e) => setAsMethod(e.target.value as "INSTALLATION" | "REPAIR")}
                  className="w-full border rounded-lg px-2.5 py-1.5"
                >
                  <option value="INSTALLATION">출장 AS (출장 장착 프로세스)</option>
                  <option value="REPAIR">회수 AS (수리 프로세스)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-600 mb-1">유상 / 무상 구분</label>
                <select
                  value={asBilling}
                  onChange={(e) => setAsBilling(e.target.value as AsBillingType)}
                  className="w-full border rounded-lg px-2.5 py-1.5"
                >
                  <option value="FREE">무상 AS</option>
                  <option value="PAID">유상 AS</option>
                </select>
              </div>
            </div>
            {asBilling === "PAID" && (
              <div>
                <label className="block text-slate-600 mb-1">유상 청구 금액 (원)</label>
                <input
                  type="number"
                  min={0}
                  value={asFee}
                  onChange={(e) => setAsFee(Number(e.target.value))}
                  className="w-full border rounded-lg px-2.5 py-1.5"
                />
              </div>
            )}
            <div>
              <label className="block text-slate-600 mb-1">AS 요청 내역</label>
              <input
                value={asProductNote}
                onChange={(e) => setAsProductNote(e.target.value)}
                className="w-full border rounded-lg px-2.5 py-1.5"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAsModal(false)}
                className="px-3 py-1.5 rounded-lg border"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-amber-600 text-white font-semibold"
              >
                AS 등록
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
