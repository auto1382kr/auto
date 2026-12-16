"use client";

import React, { useState } from "react";
import { CheckCircle2, Copy } from "lucide-react";

const CENTER_ADDRESS = "서울특별시 강동구 천호대로 1020 수리접수센터 (010-0000-0000)";

export default function CustomerRepairFormPage({ params }: { params: { token: string } }) {
  const [carrier, setCarrier] = useState("CJ대한통운");
  const [trackingNo, setTrackingNo] = useState("");
  const [symptomNote, setSymptomNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleCopyAddress = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(CENTER_ADDRESS).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="max-w-md mx-auto p-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <div>
          <div className="text-[11px] font-mono text-slate-400">TOKEN: {params.token}</div>
          <h1 className="text-lg font-bold text-slate-900 mt-0.5">수리 물품 발송 주소 및 송장 입력</h1>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
          <div className="font-semibold text-slate-800">보내실 주소 안내</div>
          <div className="text-slate-700">{CENTER_ADDRESS}</div>
          <button
            type="button"
            onClick={handleCopyAddress}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-300 text-slate-700 font-medium"
          >
            <Copy className="w-3 h-3" />
            {copied ? "복사 완료" : "주소 복사"}
          </button>
        </div>

        {submitted ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              반송 송장번호 등록 완료
            </div>
            <div>택배사: {carrier}</div>
            <div>송장번호: {trackingNo}</div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">택배사</label>
              <select
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              >
                <option value="CJ대한통운">CJ대한통운</option>
                <option value="롯데택배">롯데택배</option>
                <option value="한진택배">한진택배</option>
                <option value="로젠택배">로젠택배</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">발송 택배 송장번호 *</label>
              <input
                required
                placeholder="송장번호를 입력해 주세요"
                value={trackingNo}
                onChange={(e) => setTrackingNo(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">고장 증상 메모 (선택)</label>
              <textarea
                rows={3}
                placeholder="증상을 간단히 적어 주세요"
                value={symptomNote}
                onChange={(e) => setSymptomNote(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800"
            >
              송장번호 등록
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
