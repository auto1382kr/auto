"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";

export default function CustomerInstallFormPage({ params }: { params: { token: string } }) {
  const [phone010, setPhone010] = useState("");
  const [carModel, setCarModel] = useState("");
  const [modelYear, setModelYear] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [vin17, setVin17] = useState("");
  const [addressDetail, setAddressDetail] = useState("");
  const [desiredDatetime, setDesiredDatetime] = useState("2026-12-17 14:00");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="max-w-md mx-auto p-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <div>
          <div className="text-[11px] font-mono text-slate-400">TOKEN: {params.token}</div>
          <h1 className="text-lg font-bold text-slate-900 mt-0.5">출장 장착 정보 및 일정 입력</h1>
          <p className="text-xs text-slate-500 mt-1">
            050 안심번호로 주문하신 경우에도 원활한 일정 안내를 위해 010 실연락처를 입력해 주세요.
          </p>
        </div>

        {submitted ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1.5">
            <div className="font-bold flex items-center gap-1.5 text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              정보 입력 및 일정 신청 완료
            </div>
            <div>연락처: {phone010}</div>
            <div>
              차량: {carModel} ({modelYear}) / {plateNumber}
            </div>
            <div>방문 주소: {addressDetail}</div>
            <div>희망 일시: {desiredDatetime}</div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">010 실연락처 *</label>
              <input
                required
                type="tel"
                placeholder="010-1234-5678"
                value={phone010}
                onChange={(e) => setPhone010(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">차종 *</label>
                <input
                  required
                  placeholder="예: 현대 아반떼 CN7"
                  value={carModel}
                  onChange={(e) => setCarModel(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">연식 *</label>
                <input
                  required
                  placeholder="예: 2023"
                  value={modelYear}
                  onChange={(e) => setModelYear(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">차량번호 *</label>
                <input
                  required
                  placeholder="예: 123가4567"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">차대번호(17자리)</label>
                <input
                  maxLength={17}
                  placeholder="VIN 17자리"
                  value={vin17}
                  onChange={(e) => setVin17(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                방문 위치 (상세 지번 주소 포함) *
              </label>
              <input
                required
                placeholder="시/군/구 및 상세 지번 주소 입력"
                value={addressDetail}
                onChange={(e) => setAddressDetail(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">희망 장착 일시 *</label>
              <input
                required
                type="text"
                value={desiredDatetime}
                onChange={(e) => setDesiredDatetime(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700"
            >
              입력 완료 및 일정 신청
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
