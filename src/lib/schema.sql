-- PostgreSQL 스키마 (고객 마스터, 차량 보안코드 자산, 주문/장착/수리/AS 이력, 재고 및 패키지)
-- 대용량 영상/사진 파일은 Google Drive에 저장하고, 이 DB에는 Drive File ID/경로 및 메타데이터만 저장합니다.

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name VARCHAR(100) NOT NULL,
  phone_010 VARCHAR(20),
  phone_050 VARCHAR(20),
  memo TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  car_model VARCHAR(120) NOT NULL,
  model_year VARCHAR(20),
  plate_number VARCHAR(30),
  vin_17 VARCHAR(25),
  pin_mode VARCHAR(10) NOT NULL DEFAULT 'FIXED', -- FIXED | OTP | UNKNOWN
  ecu_pin_code VARCHAR(60),
  door_key_code VARCHAR(60),
  security_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicles_plate ON vehicles(plate_number);
CREATE INDEX IF NOT EXISTS idx_vehicles_vin ON vehicles(vin_17);

CREATE TABLE IF NOT EXISTS inventory_items (
  sku VARCHAR(60) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  supply_type VARCHAR(20) NOT NULL, -- DROPSHIP | STOCKED | PACKAGE
  stock_qty INTEGER NOT NULL DEFAULT 0,
  safety_stock_qty INTEGER NOT NULL DEFAULT 3,
  supplier_name VARCHAR(120),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS package_components (
  package_sku VARCHAR(60) NOT NULL REFERENCES inventory_items(sku) ON DELETE CASCADE,
  component_sku VARCHAR(60) NOT NULL REFERENCES inventory_items(sku) ON DELETE RESTRICT,
  qty_per_package INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (package_sku, component_sku)
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code VARCHAR(60) UNIQUE NOT NULL,
  channel VARCHAR(40) NOT NULL, -- SMARTSTORE | COUPANG | CAFE24 | MANUAL | OTHER
  order_type VARCHAR(20) NOT NULL, -- PARCEL | INSTALLATION | REPAIR
  is_as BOOLEAN NOT NULL DEFAULT FALSE,
  as_billing VARCHAR(10), -- FREE | PAID (is_as = true 일 때)
  as_fee INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(50) NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers(id),
  vehicle_id UUID REFERENCES vehicles(id),
  product_name VARCHAR(255) NOT NULL,
  sku VARCHAR(60),
  supply_type VARCHAR(20) NOT NULL DEFAULT 'DROPSHIP', -- DROPSHIP | STOCKED | PACKAGE
  raw_phone VARCHAR(20) NOT NULL,
  notify_channel VARCHAR(10) NOT NULL, -- ALIMTALK | LMS
  customer_token VARCHAR(100) UNIQUE NOT NULL,
  address_detail TEXT,
  desired_datetime VARCHAR(100),
  return_carrier VARCHAR(60),
  return_tracking_no VARCHAR(100),
  outbound_tracking_no VARCHAR(100),
  repair_feasible VARCHAR(20), -- FEASIBLE | INFEASIBLE
  repair_quote_note TEXT,
  assigned_technician VARCHAR(80),
  route_order INTEGER,
  arrived_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  platform_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  media_category VARCHAR(30) NOT NULL, -- SECURITY_PROOF | WORK_VIDEO | WORK_PHOTO | REPAIR_INSPECTION
  gdrive_file_id VARCHAR(150) NOT NULL,
  gdrive_url TEXT NOT NULL,
  mime_type VARCHAR(100),
  ai_highlights_json JSONB,
  edited_gdrive_url TEXT,
  blog_draft TEXT,
  shorts_script TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
