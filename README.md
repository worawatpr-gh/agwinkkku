# 🌱 AG winkkku

**AG winkkku** คือ Web Application สำหรับค้นหา เลือกซื้อ และดูแลต้นไม้ พร้อมเครื่องมือช่วยวิเคราะห์สุขภาพต้นไม้ด้วย AI

ผู้ใช้สามารถเลือกชมต้นไม้ ดูรายละเอียดและวิธีดูแล เพิ่มสินค้าลงตะกร้า จัดการคำสั่งซื้อ และบันทึกต้นไม้ที่ตนเองดูแลได้ นอกจากนี้ระบบยังรองรับ QR Code สำหรับเปิดดูข้อมูลของต้นไม้แต่ละต้น

**Production:** https://agwinkkku.vercel.app/

**Repository:** https://github.com/worawatpr-gh/agwinkkku

---

## ✨ ฟีเจอร์หลัก

- **Plant Shop** — ค้นหาและเลือกชมต้นไม้ พร้อมดูราคา รูปภาพ รายละเอียด และข้อมูลการดูแล
- **Shopping Cart & Orders** — จัดการตะกร้าสินค้าและติดตามคำสั่งซื้อ
- **My Plants** — บันทึกต้นไม้ที่ดูแล ปรับชื่อ รูปภาพ และรายละเอียดของต้นไม้แต่ละต้น
- **Plant QR Identity** — QR Code เชื่อมไปยังหน้าข้อมูลต้นไม้รายต้นผ่าน QR token
- **Plant Care** — แสดงข้อมูลการรดน้ำ แสง ดิน ปุ๋ย และอุณหภูมิ
- **AI Plant Diagnosis** — ส่งรูปต้นไม้ให้ Google Gemini ช่วยวิเคราะห์ผ่าน Server Function
- **User Roles** — แยกสิทธิ์การใช้งานเป็น customer, staff และ admin
- **Shop Management** — รองรับการสมัครและจัดการร้านค้าตามสิทธิ์ที่ระบบกำหนด

### แนวคิด QR รายต้น

QR Code ใช้ระบุต้นไม้แต่ละต้นผ่าน `qr_token` ไม่ใช่เพียงเปิดหน้าข้อมูลพันธุ์ไม้ทั่วไป

```text
QR Code
   ↓
QR Token
   ↓
Plant Instance
   ↓
ข้อมูลต้นไม้รายต้น
```

ตัวอย่าง URL: `/p/PLANT-000001`

---

## 🧰 Technology Stack

| Technology | หน้าที่ |
| --- | --- |
| React 19 | สร้าง User Interface |
| TypeScript | ภาษาหลักและตรวจสอบชนิดข้อมูล |
| TanStack Start / TanStack Router | Routing และ Server Functions |
| Vite | Development Server และ Build |
| Tailwind CSS 4 | Styling |
| Radix UI | UI primitives |
| Supabase | Database, Authentication และ Storage |
| Google Gemini (@google/genai) | วิเคราะห์รูปภาพต้นไม้ด้วย AI |
| GitHub | Source Code และ Pull Requests |
| Vercel | Hosting และ Deployment |

---

## 🗂️ โครงสร้างโปรเจกต์

โครงสร้างหลักที่ควรรู้:

```text
agwinkkku/
├── public/                     # Static assets
├── src/
│   ├── components/             # UI components
│   ├── lib/
│   │   ├── ai.ts               # เรียก AI Server Function
│   │   ├── ai.server.ts        # ติดต่อ Google Gemini ฝั่ง Server
│   │   ├── qr.ts               # สร้าง URL สำหรับ QR รายต้น
│   │   ├── roles.ts            # Role และสิทธิ์ผู้ใช้
│   │   ├── store.tsx           # Global state และ business logic
│   │   ├── supabase.ts         # Supabase client
│   │   └── supabase-data.ts    # ฟังก์ชันอ่าน/จัดการข้อมูล Supabase
│   └── routes/                 # หน้าเว็บตาม file-based routing
│       ├── index.tsx           # หน้าแรก
│       ├── shop.index.tsx      # หน้าร้านต้นไม้
│       ├── shop.$plantId.tsx   # รายละเอียดต้นไม้
│       ├── cart.tsx            # ตะกร้าสินค้า
│       ├── checkout.tsx        # ชำระ/ยืนยันคำสั่งซื้อ
│       ├── orders.tsx          # คำสั่งซื้อ
│       ├── profile.tsx         # โปรไฟล์
│       ├── my-plants.index.tsx # ต้นไม้ของฉัน
│       ├── ai.tsx              # วิเคราะห์ต้นไม้ด้วย AI
│       ├── p.$qrToken.tsx      # หน้าข้อมูลจาก QR token
│       ├── staff.*.tsx         # หน้าสำหรับ Staff
│       └── admin.*.tsx         # หน้าสำหรับ Admin
├── supabase/
│   └── migrations/             # SQL migrations
├── package.json
├── vite.config.ts
└── README.md
```

> รายการด้านบนเป็นไฟล์และโฟลเดอร์สำคัญ ไม่ใช่รายการทั้งหมดของ Repository

---

## 💻 Requirements

ติดตั้งเครื่องมือเหล่านี้ก่อนเริ่มพัฒนา:

- Node.js (แนะนำเวอร์ชัน LTS)
- npm
- Git
- GitHub Account และสิทธิ์เข้าถึง Repository

ตรวจสอบเวอร์ชัน:

```bash
node -v
npm -v
git --version
```

---

## 🚀 Installation

Clone Repository:

```bash
git clone https://github.com/worawatpr-gh/agwinkkku.git
cd agwinkkku
npm install
```

สร้างไฟล์ `.env.local` ที่ Root ของโปรเจกต์ แล้วกำหนด Environment Variables ตามหัวข้อถัดไป

เริ่ม Development Server:

```bash
npm run dev
```

เปิด URL ที่แสดงใน Terminal

**สำหรับ Windows PowerShell** หากเรียก `npm` หรือ `npx` ไม่ได้เนื่องจาก Execution Policy ให้ใช้คำสั่ง `.cmd`:

```powershell
npm.cmd install
npm.cmd run dev
```

---

## 🔐 Environment Variables

โปรเจกต์ต้องใช้ค่าต่อไปนี้ในไฟล์ `.env.local`:

```env
# Supabase — ใช้ในฝั่ง Client
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY

# URL หลักของเว็บไซต์ ใช้สร้าง URL สำหรับ QR Code
VITE_APP_URL=http://localhost:3000

# Google Gemini — ใช้ฝั่ง Server เท่านั้น
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

### รายละเอียด

| Variable | ใช้สำหรับ |
| --- | --- |
| `VITE_SUPABASE_URL` | URL ของ Supabase Project |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key สำหรับ Supabase Client |
| `VITE_APP_URL` | URL หลักที่ใช้สร้างลิงก์ QR Code |
| `GEMINI_API_KEY` | API Key สำหรับ Google Gemini ฝั่ง Server |

**ข้อควรระวังด้านความปลอดภัย**

- ห้าม Commit `.env`, `.env.local` หรือไฟล์ที่มี Secret ขึ้น GitHub
- ห้ามใส่ `GEMINI_API_KEY` ใน React component หรือไฟล์ที่ถูกส่งไปยัง Browser
- ห้ามเปิดเผย Supabase Service Role Key หรือ Database password
- ตั้งค่า Environment Variables ใน Vercel แยกตาม Environment ที่ใช้งาน เช่น Production และ Preview
- ค่า `VITE_*` จะถูกนำไปใช้ในฝั่ง Client จึงห้ามใส่ Secret ลงในตัวแปรกลุ่มนี้

หากเปลี่ยน Environment Variables บน Vercel ต้อง Redeploy เพื่อให้ Deployment ใหม่รับค่าเหล่านั้น

---

## 🗄️ Supabase และฐานข้อมูล

Supabase ใช้สำหรับบริการหลักของระบบ เช่น:

- Authentication และ Session
- Profiles และ User Roles
- Plants และข้อมูลการดูแลต้นไม้
- Shops
- Orders และ Order Items
- Reviews และ Plant Diagnoses
- User Plants และข้อมูลการดูแลรายต้น
- Storage สำหรับรูปภาพ

### Database Migration

ไฟล์ SQL migration ของโปรเจกต์อยู่ใน:

```text
supabase/migrations/
```

ตัวอย่าง migration สำหรับตะกร้าสินค้า:

```text
20260930_create_cart_items.sql
```

เมื่อตั้งค่าฐานข้อมูลใหม่หรืออัปเดตโค้ดที่ต้องใช้ migration ให้ตรวจสอบไฟล์ SQL และนำไปรันใน Supabase SQL Editor ของ Project ที่ถูกต้องก่อนใช้งานฟังก์ชันที่เกี่ยวข้อง

> การ Merge ไฟล์ SQL เข้า GitHub ไม่ได้ทำให้ Supabase Database เปลี่ยนแปลงโดยอัตโนมัติ ต้องนำ Migration ไป Apply กับฐานข้อมูลจริงด้วย

### ตรวจสอบการเชื่อมต่อ

หากเว็บไซต์โหลดข้อมูลไม่ได้ ให้ตรวจสอบตามลำดับ:

1. Project URL ใน Supabase
2. ค่า `VITE_SUPABASE_URL` ใน Environment Variables ของ Vercel
3. ค่า Publishable Key
4. สถานะ Supabase Project และการเชื่อมต่อ DNS/เครือข่าย
5. Table, Column และ Row Level Security (RLS) ที่ฟังก์ชันนั้นเรียกใช้

---

## 🤖 AI Plant Diagnosis

ไฟล์ที่เกี่ยวข้อง:

```text
src/routes/ai.tsx
src/lib/ai.ts
src/lib/ai.server.ts
```

ลำดับการทำงานโดยสรุป:

```text
ผู้ใช้เลือกรูปต้นไม้และส่งคำขอ
              ↓
         /ai route
              ↓
          testAi()
              ↓
      TanStack Server Function
              ↓
        runPlantAi()
              ↓
        Google Gemini
              ↓
       ส่งผลกลับหน้าเว็บ
```

- ใช้แพ็กเกจ `@google/genai`
- ใช้ Environment Variable ชื่อ `GEMINI_API_KEY`
- เรียก Gemini จากไฟล์ฝั่ง Server
- มีการ Retry เมื่อเกิดข้อผิดพลาดชั่วคราวบางประเภท เช่น 503
- อย่านำ API Key ไปไว้ใน Frontend หรือ Commit ลง Repository

---

## 🧪 ตรวจสอบก่อนส่งงาน

คำสั่งที่ใช้ตรวจสอบ:

ตรวจ TypeScript:

```bash
npx tsc --noEmit
```

Build:

```bash
npm run build
```

Lint:

```bash
npm run lint
```

สำหรับ Windows PowerShell:

```powershell
npx.cmd tsc --noEmit
npm.cmd run build
npm.cmd run lint
```

ควรรันการตรวจสอบที่เกี่ยวข้องให้ผ่าน และทดลองหน้าที่ได้รับผลกระทบก่อนเปิด Pull Request

---

## 🔀 Git Workflow

โปรเจกต์ใช้แนวทาง **Branch → Pull Request → Review → Merge**

### 1. อัปเดต main ก่อนเริ่มงาน

```bash
git checkout main
git pull origin main
```

### 2. สร้าง Branch ใหม่

อย่าทำงานบน `main` โดยตรง:

```bash
git checkout -b feature/plant-detail
```

ตัวอย่างชื่อ Branch:

```text
feature/...   เพิ่มความสามารถใหม่
fix/...       แก้ไข Bug
docs/...      แก้ไขเอกสาร
refactor/...  ปรับโครงสร้าง Code
chore/...     งานตั้งค่าและบำรุงรักษา
```

### 3. Commit

```bash
git add .
git commit -m "feat: add plant detail page"
```

ตัวอย่าง Commit Prefix:

| Prefix | ความหมาย |
| --- | --- |
| `feat` | เพิ่มฟังก์ชัน |
| `fix` | แก้ Bug |
| `docs` | แก้เอกสาร |
| `refactor` | ปรับโครงสร้างโดยไม่เปลี่ยนพฤติกรรมหลัก |
| `chore` | งานตั้งค่าหรือบำรุงรักษา |

### 4. Push และเปิด Pull Request

```bash
git push -u origin feature/plant-detail
```

จากนั้นเปิด Pull Request จาก Branch ของตนเองไปยัง `main`

### 5. Checklist ก่อน Merge

- [ ] ทำงานตรงตาม Requirement
- [ ] ตรวจสอบหน้าที่เกี่ยวข้องทั้ง Desktop และ Mobile
- [ ] ไม่มี Error ใน Console
- [ ] `npx tsc --noEmit` ผ่าน
- [ ] `npm run build` ผ่าน
- [ ] ไม่ Commit Environment Variables หรือ Secret
- [ ] ไม่ทำให้ฟังก์ชันเดิมเสีย
- [ ] ตรวจสอบผลกระทบต่อ Supabase และ RLS หากมีการเปลี่ยนแปลงฐานข้อมูล

---

## 👥 User Roles

ระบบมี Role หลัก 3 ประเภท:

| Role | คำอธิบาย |
| --- | --- |
| `customer` | ผู้ใช้งานและผู้ซื้อ |
| `staff` | ผู้ดูแลการดำเนินงานของร้าน |
| `admin` | ผู้ดูแลระบบ |

การกำหนดสิทธิ์ต้องสอดคล้องกับข้อมูลและนโยบายใน Supabase ไม่ควรพึ่งการซ่อนปุ่มหรือป้องกันเฉพาะฝั่ง Frontend

ไฟล์ที่เกี่ยวข้อง:

```text
src/lib/roles.ts
src/lib/store.tsx
```

---

## ⚠️ ไฟล์และส่วนที่ต้องระมัดระวัง

| Path | เหตุผล |
| --- | --- |
| `src/lib/store.tsx` | Global State และ Business Logic หลายส่วน |
| `src/lib/supabase.ts` | การสร้าง Supabase Client และ Environment Variables |
| `src/lib/supabase-data.ts` | การอ่านและจัดการข้อมูลจาก Supabase |
| `src/lib/roles.ts` | Role และการกำหนดสิทธิ์ |
| `src/lib/ai.server.ts` | การเรียก Google Gemini ฝั่ง Server |
| `supabase/migrations/` | การเปลี่ยนแปลงโครงสร้างฐานข้อมูล |

ก่อนแก้ไขส่วนเหล่านี้ ควรตรวจสอบผู้เรียกใช้ (dependencies) และผลกระทบต่อหน้าที่เกี่ยวข้องเสมอ

---

## 🆘 เมื่อพบปัญหา

เมื่อแจ้งปัญหาให้ทีม ควรแนบข้อมูล:

1. กำลังทำอะไรอยู่
2. คาดหวังผลลัพธ์อย่างไร
3. เกิดอะไรขึ้นจริง
4. Error Message จาก Console หรือ Terminal
5. ไฟล์หรือหน้าที่เกี่ยวข้อง
6. ขั้นตอนที่ทำให้เกิดปัญหา

ตัวอย่าง:

```text
กำลังทดสอบหน้า Shop

Expected:
แสดงรายการต้นไม้จาก Supabase

Actual:
หน้าเว็บแสดงข้อความว่าไม่สามารถโหลดข้อมูลต้นไม้ได้

Error:
คัดลอก Error จาก Browser Console

Steps:
1. เปิดหน้าเว็บ
2. เข้าเมนูร้านต้นไม้
3. พบข้อความแจ้งเตือน
```

---

## 🌱 Development Principle

> **เพิ่มความสามารถใหม่โดยไม่ทำลายความสามารถเดิม**

ก่อนแก้ไขระบบ ให้ตรวจสอบความเชื่อมโยงของส่วนต่าง ๆ:

```text
Frontend / Routes
       ↓
Components / State
       ↓
Business Logic
       ↓
Supabase / External Services
       ↓
Authentication / Authorization
```

ทำงานผ่าน Branch แยก ทดสอบผลกระทบ และส่ง Pull Request เพื่อให้ตรวจสอบก่อน Merge ทุกครั้ง

---

**AG winkkku — Plant discovery, shopping and care in one place.**
