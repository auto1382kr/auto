export type ChannelType = "SMARTSTORE" | "COUPANG" | "CAFE24" | "MANUAL" | "OTHER";
export type OrderType = "PARCEL" | "INSTALLATION" | "REPAIR";
export type SupplyType = "DROPSHIP" | "STOCKED" | "PACKAGE";
export type NotifyChannel = "ALIMTALK" | "LMS";
export type AsBillingType = "FREE" | "PAID";
export type PinModeType = "FIXED" | "OTP" | "UNKNOWN";

export type OrderStatus =
  | "NEW_ORDER"
  | "PARCEL_READY"
  | "PARCEL_SHIPPED"
  | "WAIT_CUSTOMER_INFO"
  | "WAIT_DISPATCH"
  | "DISPATCHED_TODAY"
  | "ON_SITE"
  | "PROOF_UPLOADED"
  | "WORK_IN_PROGRESS"
  | "WAIT_ADMIN_APPROVAL"
  | "WAIT_RETURN_TRACKING"
  | "RETURN_IN_TRANSIT"
  | "RETURN_RECEIVED"
  | "INSPECTION_NEGOTIATION"
  | "REPAIR_IN_PROGRESS"
  | "REPAIR_SHIPPED"
  | "CANCELLED_RETURNED"
  | "COMPLETED";

export interface CustomerRecord {
  id: string;
  customerName: string;
  phone010?: string;
  phone050?: string;
  memo?: string;
}

export interface VehicleAsset {
  id: string;
  customerId: string;
  carModel: string;
  modelYear?: string;
  plateNumber?: string;
  vin17?: string;
  pinMode: PinModeType;
  ecuPinCode?: string;
  doorKeyCode?: string;
  securityNotes?: string;
}

export interface PackageComponentRule {
  componentSku: string;
  qtyPerPackage: number;
}

export interface InventoryItem {
  sku: string;
  name: string;
  supplyType: SupplyType;
  stockQty: number;
  safetyStockQty: number;
  supplierName?: string;
  components?: PackageComponentRule[];
}

export interface MediaAssetRecord {
  id: string;
  mediaCategory: "SECURITY_PROOF" | "WORK_VIDEO" | "WORK_PHOTO" | "REPAIR_INSPECTION";
  gdriveFileId: string;
  gdriveUrl: string;
  aiHighlights?: { startSec: number; endSec: number; label: string }[];
  editedGdriveUrl?: string;
  blogDraft?: string;
  shortsScript?: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  channel: ChannelType;
  orderType: OrderType;
  isAs: boolean;
  asBilling?: AsBillingType;
  asFee?: number;
  status: OrderStatus;
  customerId: string;
  vehicleId?: string;
  productName: string;
  sku?: string;
  supplyType: SupplyType;
  rawPhone: string;
  notifyChannel: NotifyChannel;
  customerToken: string;
  addressDetail?: string;
  desiredDatetime?: string;
  returnCarrier?: string;
  returnTrackingNo?: string;
  outboundTrackingNo?: string;
  repairFeasible?: "FEASIBLE" | "INFEASIBLE";
  repairQuoteNote?: string;
  assignedTechnician?: string;
  routeOrder?: number;
  arrivedAt?: string;
  completedAt?: string;
  platformSyncedAt?: string;
  createdAt: string;
  media: MediaAssetRecord[];
}
