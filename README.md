# 🌱 AG winkkku

**Plant discovery, shopping and care in one place.**

AG winkkku คือเว็บแอปพลิเคชันสำหรับค้นหาและเลือกซื้อต้นไม้ จัดการร้านค้าและคำสั่งซื้อ รวมถึงบันทึกต้นไม้ที่ดูแลเป็นรายต้น พร้อมฟีเจอร์ช่วยวิเคราะห์สุขภาพต้นไม้ด้วย AI

โปรเจกต์นี้มุ่งรวมประสบการณ์ตั้งแต่การค้นหาต้นไม้ การซื้อ การติดตามคำสั่งซื้อ ไปจนถึงการดูแลต้นไม้หลังการซื้อไว้ในแพลตฟอร์มเดียว

<p align="center">
  <a href="https://agwinkkku.vercel.app/"><strong>🚀 ทดลองใช้งานเว็บไซต์ (Live Demo)</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/worawatpr-gh/agwinkkku"><strong>💻 Source Code</strong></a>
</p>

---

## ✨ Key Features

- **Plant Shop** — ค้นหาและเลือกชมต้นไม้ ดูราคา รูปภาพ รายละเอียด และคำแนะนำการดูแล
- **Shopping Cart & Orders** — เพิ่มสินค้าในตะกร้าและจัดการคำสั่งซื้อ
- **Shop Management** — รองรับการสมัครและจัดการร้านค้าตามบทบาทและสิทธิ์ของผู้ใช้
- **My Plants** — บันทึกและจัดการข้อมูลต้นไม้ที่ผู้ใช้เป็นเจ้าของหรือดูแล
- **Plant QR Identity** — ใช้ QR Token เพื่อเข้าถึงข้อมูลของต้นไม้แต่ละต้น ไม่ใช่เพียงหน้าข้อมูลพันธุ์ไม้
- **Plant Care** — แสดงข้อมูลที่เกี่ยวข้องกับการดูแล เช่น การรดน้ำ แสง ดิน ปุ๋ย และอุณหภูมิ
- **AI Plant Diagnosis** — ส่งภาพต้นไม้ให้ Google Gemini ช่วยวิเคราะห์ผ่านการทำงานฝั่ง Server
- **Role-based Access** — แยกบทบาทผู้ใช้เป็น Customer, Staff และ Admin

## 🧭 How It Works

ภาพรวมประสบการณ์การใช้งาน:

1. ผู้ใช้ค้นหาและเลือกชมต้นไม้จากหน้า Shop
2. ดูรายละเอียดสินค้าและเพิ่มสินค้าลงตะกร้า
3. ดำเนินการสั่งซื้อและติดตามคำสั่งซื้อ
4. บันทึกต้นไม้ไว้ใน My Plants
5. ใช้ QR Code เพื่อเปิดข้อมูลของต้นไม้รายต้น และใช้ AI ช่วยวิเคราะห์ภาพต้นไม้

### QR Identity: หนึ่ง QR Code ต่อต้นไม้หนึ่งต้น

ระบบใช้ `qr_token` เพื่อระบุต้นไม้แต่ละต้นผ่านข้อมูล Plant Instance ทำให้ QR Code เชื่อมโยงกับข้อมูลเฉพาะของต้นไม้นั้น

```text
QR Code
   ↓
QR Token
   ↓
Plant Instance
   ↓
ข้อมูลต้นไม้รายต้น
```

ตัวอย่างรูปแบบเส้นทาง: `/p/<qrToken>`

## 🧰 Technology Stack

| Technology | Usage |
| --- | --- |
| React 19 | สร้างส่วนติดต่อผู้ใช้ |
| TypeScript | พัฒนาและตรวจสอบชนิดข้อมูล |
| TanStack Start / TanStack Router | Routing และ Server Functions |
| Vite | Development และ Build |
| Tailwind CSS 4 | Styling |
| Radix UI | UI primitives |
| Supabase | Database, Authentication และ Storage |
| Google Gemini (`@google/genai`) | ช่วยวิเคราะห์ภาพต้นไม้ด้วย AI |
| Vercel | Hosting และ Deployment |
| GitHub | Source control และ Pull Requests |

## 🏗️ System Overview

โครงสร้างการทำงานหลักของระบบ:

```text
User
  │
  ▼
React UI / TanStack Routes
  │
  ├── Client-side state & business logic
  │
  ├── TanStack Server Functions
  │       └── Google Gemini API
  │
  ▼
Supabase
  ├── Authentication
  ├── PostgreSQL Database
  ├── Row Level Security (RLS)
  └── Storage
```

- Frontend รับผิดชอบการแสดงผลและประสบการณ์ใช้งาน
- Server Functions ใช้จัดการงานที่ไม่ควรเปิดเผยข้อมูลสำคัญบน Client เช่น การเรียก Gemini API
- Supabase ใช้จัดเก็บข้อมูลและจัดการ Authentication
- RLS ช่วยกำหนดการเข้าถึงข้อมูลในระดับฐานข้อมูล โดยต้องทำงานร่วมกับสิทธิ์และการตรวจสอบฝั่ง Server

## 🧩 Project Structure

โครงสร้างไฟล์และโฟลเดอร์สำคัญ:

```text
agwinkkku/
├── public/                     # Static assets
├── src/
│   ├── components/             # UI components
│   ├── lib/
│   │   ├── ai.ts               # เรียกใช้งาน AI
│   │   ├── ai.server.ts        # ติดต่อ Google Gemini ฝั่ง Server
│   │   ├── qr.ts               # สร้าง URL สำหรับ QR รายต้น
│   │   ├── roles.ts            # Role และสิทธิ์ผู้ใช้
│   │   ├── store.tsx           # Global state และ business logic
│   │   ├── supabase.ts         # Supabase client
│   │   └── supabase-data.ts    # อ่านและจัดการข้อมูล Supabase
│   └── routes/                 # File-based routes
├── supabase/
│   └── migrations/             # SQL migrations
├── package.json
├── vite.config.ts
└── README.md
```

## 🚀 Getting Started

### Requirements

- Node.js (แนะนำเวอร์ชัน LTS)
- npm
- Git
- Supabase Project
- Google Gemini API Key (สำหรับฟีเจอร์ AI)

### Installation

```bash
git clone https://github.com/worawatpr-gh/agwinkkku.git
cd agwinkkku
npm install
```

สร้างไฟล์ `.env.local` ที่ Root ของโปรเจกต์ แล้วกำหนดค่าตามตัวอย่างด้านล่าง

### Environment Variables

```env
# Supabase
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY

# Application URL (ใช้สร้าง URL สำหรับ QR Code)
VITE_APP_URL=http://localhost:3000

# Google Gemini — Server only
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

| Variable | Description |
| --- | --- |
| `VITE_SUPABASE_URL` | URL ของ Supabase Project |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable Key สำหรับ Supabase Client |
| `VITE_APP_URL` | URL หลักของแอปพลิเคชัน |
| `GEMINI_API_KEY` | API Key สำหรับ Google Gemini ที่ใช้ฝั่ง Server เท่านั้น |

> **Security:** ตัวแปรที่ขึ้นต้นด้วย `VITE_` จะถูกนำไปใช้ในฝั่ง Client ห้ามใส่ Secret ลงในตัวแปรกลุ่มนี้ และห้าม Commit ไฟล์ Environment, Service Role Key หรือ Database Password ลง Repository

### Run Locally

```bash
npm run dev
```

เปิด URL ที่แสดงใน Terminal

สำหรับ Windows PowerShell หากเรียก `npm` ไม่ได้เนื่องจาก Execution Policy ให้ใช้:

```powershell
npm.cmd install
npm.cmd run dev
```

## 🗄️ Database & Security

โปรเจกต์ใช้ Supabase สำหรับข้อมูลหลัก เช่น:

- Profiles และ User Roles
- Plants และ Shops
- Orders และ Order Items
- User Plants และข้อมูลการดูแลต้นไม้
- Reviews และ Plant Diagnoses
- รูปภาพที่จัดเก็บผ่าน Supabase Storage

### Database Migrations

ไฟล์ Migration อยู่ใน:

```text
supabase/migrations/
```

เมื่อตั้งค่าฐานข้อมูลใหม่หรือมีการเปลี่ยนแปลง Schema ให้ตรวจสอบ Migration และนำไปรันกับ Supabase Project ที่ถูกต้องก่อนใช้งาน

> การ Push หรือ Merge ไฟล์ SQL เข้า GitHub ไม่ได้เปลี่ยนแปลงฐานข้อมูล Supabase โดยอัตโนมัติ ต้อง Apply Migration กับฐานข้อมูลจริงด้วย

### Security Principles

- ใช้ Supabase Authentication เพื่อระบุตัวตนผู้ใช้
- ใช้ Row Level Security (RLS) ควบคุมการเข้าถึงแถวข้อมูล
- แยกสิทธิ์ตามบทบาท Customer, Staff และ Admin
- งานที่ต้องใช้ Secret เช่น Gemini API Key ทำงานผ่าน Server
- การตรวจสอบสิทธิ์ที่สำคัญต้องไม่พึ่งการซ่อนปุ่มหรือการตรวจสอบเฉพาะ Frontend

## 🤖 AI Plant Diagnosis

ฟีเจอร์ AI ใช้ Google Gemini ผ่านแพ็กเกจ `@google/genai` โดยส่งคำขอผ่าน Server Function เพื่อลดความเสี่ยงจากการเปิดเผย API Key ใน Browser

ไฟล์ที่เกี่ยวข้อง:

```text
src/routes/ai.tsx
src/lib/ai.ts
src/lib/ai.server.ts
```

ภาพรวมการทำงาน:

```text
เลือกภาพต้นไม้
     ↓
AI Route
     ↓
Server Function
     ↓
Google Gemini
     ↓
แสดงผลการวิเคราะห์
```

ผลการวิเคราะห์จาก AI ใช้เป็นข้อมูลประกอบการดูแลต้นไม้ ไม่ควรถือเป็นการวินิจฉัยจากผู้เชี่ยวชาญโดยตรง

## 🧪 Development & Quality Checks

ก่อนส่งการเปลี่ยนแปลง ควรตรวจสอบ TypeScript, Build และ Lint ตาม Scripts ที่กำหนดไว้ในโปรเจกต์:

```bash
npx tsc --noEmit
npm run build
npm run lint
```

บน Windows PowerShell:

```powershell
npx.cmd tsc --noEmit
npm.cmd run build
npm.cmd run lint
```

ควรทดลองใช้งานหน้าที่ได้รับผลกระทบ และตรวจสอบ Browser Console รวมถึงผลกระทบต่อ Supabase/RLS เมื่อมีการแก้ไขส่วนที่เกี่ยวข้อง

## 🔀 Contribution Workflow

โปรเจกต์ใช้แนวทาง Branch → Pull Request → Review → Merge

```bash
git checkout main
git pull origin main
git checkout -b feature/your-feature
```

หลังพัฒนาและทดสอบแล้ว:

```bash
git add .
git commit -m "feat: describe your change"
git push -u origin feature/your-feature
```

จากนั้นเปิด Pull Request เพื่อให้ตรวจสอบก่อน Merge เข้าสู่ `main`

## 👤 User Roles

| Role | Responsibility |
| --- | --- |
| `customer` | ผู้ใช้งานและผู้ซื้อ |
| `staff` | ผู้ดูแลการดำเนินงานของร้าน |
| `admin` | ผู้ดูแลระบบ |

การกำหนดสิทธิ์ต้องสอดคล้องกับนโยบายในฐานข้อมูลและการตรวจสอบฝั่ง Server

## 🌱 Development Principle

> **เพิ่มความสามารถใหม่โดยไม่ทำลายความสามารถเดิม**

แนวทางการพัฒนาให้ความสำคัญกับการตรวจสอบผลกระทบระหว่าง Routes, Components, Business Logic, Database และระบบ Authentication/Authorization ก่อนเปลี่ยนแปลงโค้ด

---

<p align="center">
  <strong>AG winkkku</strong><br />
  Plant discovery, shopping and care in one place.
  <br /><br />
  <a href="https://agwinkkku.vercel.app/">Live Demo</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/worawatpr-gh/agwinkkku">GitHub Repository</a>
</p>
