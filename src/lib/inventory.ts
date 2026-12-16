import { InventoryItem } from "./types";

/**
 * 출고/장착 최종 승인 시 재고 차감 로직:
 * - DROPSHIP: 무재고 위탁이므로 재고 차감 없음
 * - STOCKED: 해당 SKU 재고 1 차감
 * - PACKAGE: 번들 상품에 연결된 구성품(components)의 qtyPerPackage 만큼 개별 재고 차감
 */
export function deductInventoryOnCompletion(
  items: InventoryItem[],
  sku: string | undefined,
  quantity = 1
): { updatedItems: InventoryItem[]; logs: string[] } {
  if (!sku) return { updatedItems: items, logs: ["SKU 미지정 — 재고 차감 건너뜀"] };
  const target = items.find((i) => i.sku === sku);
  if (!target) return { updatedItems: items, logs: [`SKU(${sku}) 품목 없음`] };

  if (target.supplyType === "DROPSHIP") {
    return {
      updatedItems: items,
      logs: [`[드랍쉽] ${target.name}(${target.sku}) — 무재고 위탁으로 재고 차감 생략`],
    };
  }

  const logs: string[] = [];
  const next = items.map((item) => ({ ...item }));

  if (target.supplyType === "PACKAGE" && target.components && target.components.length > 0) {
    for (const comp of target.components) {
      const compItem = next.find((x) => x.sku === comp.componentSku);
      if (compItem) {
        const deductQty = comp.qtyPerPackage * quantity;
        compItem.stockQty = Math.max(0, compItem.stockQty - deductQty);
        logs.push(
          `[패키지 구성품 차감] ${compItem.name}(${compItem.sku}) -${deductQty}개 (잔여: ${compItem.stockQty}개)`
        );
      }
    }
    const pkgItem = next.find((x) => x.sku === target.sku);
    if (pkgItem) {
      pkgItem.stockQty = Math.max(0, pkgItem.stockQty - quantity);
      logs.push(`[패키지 표시재고 차감] ${pkgItem.name} -${quantity}개 (잔여: ${pkgItem.stockQty}개)`);
    }
    return { updatedItems: next, logs };
  }

  const stockedItem = next.find((x) => x.sku === target.sku);
  if (stockedItem) {
    stockedItem.stockQty = Math.max(0, stockedItem.stockQty - quantity);
    logs.push(
      `[자사재고 차감] ${stockedItem.name}(${stockedItem.sku}) -${quantity}개 (잔여: ${stockedItem.stockQty}개)`
    );
  }
  return { updatedItems: next, logs };
}
