# 🌱 AG winkkku

ระบบร้านต้นไม้สำหรับนักศึกษาและบุคลากรในมหาวิทยาลัย
ผู้ใช้สามารถเลือกซื้อต้นไม้ ดูข้อมูลการดูแล จัดการต้นไม้ของตนเอง และใช้ AI ช่วยวิเคราะห์สุขภาพต้นไม้จากรูปภาพ

**Production:** https://agwinkku.vercel.app/

---

## 📌 สำหรับสมาชิกใหม่

ยินดีต้อนรับเข้าสู่ทีมพัฒนา **AG winkkku**

ก่อนเริ่มแก้ไขโค้ด กรุณาอ่าน README นี้ให้ครบ โดยเฉพาะส่วน:

1. การติดตั้งโปรเจกต์
2. Environment Variables
3. โครงสร้างโปรเจกต์
4. Git Branch
5. กฎการทำงานร่วมกัน

> ⚠️ อย่าแก้ `main` โดยตรง
> ให้สร้าง Branch ของตัวเองและส่ง Pull Request ก่อนรวมเข้ากับ `main`

---

# 🏗️ Technology Stack

| Technology     | ใช้สำหรับ                            |
| -------------- | ------------------------------------ |
| React          | สร้าง User Interface                 |
| TypeScript     | ภาษาหลักของโปรเจกต์                  |
| TanStack Start | Routing และ Server Functions         |
| Vite           | Development / Build                  |
| Tailwind CSS   | Styling                              |
| shadcn/ui      | UI Components                        |
| Supabase       | Database, Authentication และ Storage |
| Google Gemini         | AI วิเคราะห์รูปต้นไม้                |
| GitHub         | Source Code และ Collaboration        |
| Vercel         | Deployment                           |

---

# 🔗 Services ที่ใช้

## GitHub

ใช้เก็บ Source Code และทำงานร่วมกันในทีม

Repository:

https://github.com/worawatpr-gh/agwinkkku

---

## Vercel

ใช้ Deploy เว็บไซต์

Production:

https://agwinkku.vercel.app/

โดยปกติไม่จำเป็นต้อง Deploy เองทุกครั้ง เพราะการ Push/Merge ไปยัง Repository สามารถเชื่อมกับ Vercel ได้

---

## Supabase

ใช้สำหรับ:

* Authentication
* User Profiles
* User Roles
* Plant Data
* Orders
* Reviews
* Plant Diagnoses
* Storage
* ข้อมูลอื่น ๆ ของระบบ

---

## Google Gemini

ใช้สำหรับระบบ AI วิเคราะห์รูปต้นไม้

AI ถูกเรียกจากฝั่ง Server ไม่ควรนำ API Key ไปใส่ใน Frontend

---

# 💻 Requirements

ก่อนเริ่มทำงานควรมี:

* Node.js
* npm
* Git
* GitHub Account

ตรวจสอบว่าเครื่องมี Node.js แล้วหรือยัง:

```bash
node -v
```

ตรวจสอบ npm:

```bash
npm -v
```

ตรวจสอบ Git:

```bash
git --version
```

---

# 🚀 Installation

Clone Repository:

```bash
git clone https://github.com/worawatpr-gh/agwinkkku.git
```

เข้าโฟลเดอร์:

```bash
cd agwinkkku
```

ติดตั้ง dependencies:

```bash
npm install
```

---

# 🔐 Environment Variables

โปรเจกต์ต้องใช้ Environment Variables สำหรับการเชื่อมต่อบริการภายนอก

ตัวอย่าง:

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
GEMINI_API_KEY=...
```

> ⚠️ ห้าม Commit ไฟล์ `.env` ขึ้น GitHub

> ⚠️ ห้ามส่ง API Key ผ่าน GitHub, Discord, LINE หรือช่องทางสาธารณะ

> ⚠️ ถ้าไม่มี Environment Variables ที่จำเป็น โปรเจกต์อาจเปิดได้แต่บางฟังก์ชันจะทำงานไม่ได้

---

# ▶️ Run Development Server

ใช้คำสั่ง:

```bash
npm run dev
```

หากใช้ PowerShell แล้ว `npm` มีปัญหาเรื่อง Execution Policy ให้ใช้:

```bash
npm.cmd run dev
```

จากนั้นเปิด URL ที่ Vite แสดงใน Terminal

โดยทั่วไปจะเป็น:

```text
http://localhost:3000
```

หรือ Port ที่ Vite กำหนดให้ในขณะนั้น

---

# 🧪 ตรวจสอบก่อน Push

ก่อน Push Code ให้ตรวจสอบ TypeScript:

```bash
npx tsc --noEmit
```

หาก PowerShell มีปัญหา:

```bash
npx.cmd tsc --noEmit
```

จากนั้น Build:

```bash
npm run build
```

หรือ:

```bash
npm.cmd run build
```

ควรตรวจสอบให้ Build ผ่านก่อนสร้าง Pull Request

---

# 📁 โครงสร้างโปรเจกต์

โครงสร้างหลักโดยประมาณ:

```text
agwinkkku/
│
├── public/
│   └── robots.txt
│
├── src/
│   ├── components/
│   │
│   ├── lib/
│   │   ├── ai.ts
│   │   ├── ai.server.ts
│   │   ├── roles.ts
│   │   ├── store.tsx
│   │   ├── supabase.ts
│   │   └── supabase-data.ts
│   │
│   └── routes/
│       ├── ai.tsx
│       ├── shop.index.tsx
│       ├── shop.$plantId.tsx
│       ├── login.tsx
│       └── ...
│
├── package.json
├── vite.config.ts
└── README.md
```

---

# 🧩 ส่วนสำคัญของระบบ

## `src/lib/supabase.ts`

ใช้สร้าง Supabase Client

Frontend ใช้:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

---

## `src/lib/supabase-data.ts`

ใช้ติดต่อข้อมูลหลักจาก Supabase เช่น:

* Plants
* Plant Care
* Profiles
* User Roles
* Storage

---

## `src/lib/store.tsx`

เป็น State / Business Logic หลักของระบบ

มีส่วนเกี่ยวข้องกับ:

* User
* Cart
* Orders
* Plants
* Reviews
* User Plants
* Notifications
* Diagnosis

> ⚠️ ไฟล์นี้สำคัญมาก ก่อนแก้ควรอ่านโค้ดส่วนที่เกี่ยวข้องให้ครบ เพราะการแก้ไขอาจกระทบหลายหน้า

---

## `src/lib/roles.ts`

จัดการ Role ของผู้ใช้

ระบบมี Role หลัก:

```text
customer
staff
admin
```

แต่ละ Role มีสิทธิ์และหน้าเริ่มต้นแตกต่างกัน

---

# 🤖 AI System

ระบบ AI อยู่บริเวณ:

```text
src/routes/ai.tsx
src/lib/ai.ts
src/lib/ai.server.ts
```

Flow โดยรวม:

```text
ผู้ใช้เลือกรูปต้นไม้
        ↓
/ai
        ↓
testAi()
        ↓
Server Function
        ↓
ai.server.ts
        ↓
Google Gemini
        ↓
ผลการวิเคราะห์
        ↓
แสดงผลให้ผู้ใช้
```

### ⚠️ เรื่องความปลอดภัย

`GEMINI_API_KEY` ต้องอยู่ฝั่ง Server

ห้ามเขียน API Key ลงใน React component หรือ Source Code

ห้ามทำแบบนี้:

```ts
const apiKey = "sk-xxxxxxxx";
```

---

# 👤 User Roles

ระบบมี 3 บทบาทหลัก:

### Customer

ผู้ซื้อ/ผู้ใช้งานทั่วไป

สามารถ:

* ดูสินค้า
* ซื้อต้นไม้
* จัดการตะกร้า
* ดูคำสั่งซื้อ
* ดูต้นไม้ของตัวเอง
* ใช้ AI
* ดูข้อมูลการดูแลต้นไม้

### Staff

ผู้ดูแลการดำเนินงานของร้าน

สิทธิ์จะแตกต่างจาก Customer ตามระบบที่กำหนดไว้

### Admin

ผู้ดูแลระบบ

ใช้สำหรับจัดการส่วนที่เกี่ยวข้องกับระบบและผู้ใช้งานในระดับ Admin

> ⚠️ อย่าเปลี่ยน Role ของผู้ใช้โดยการแก้ Frontend เพียงอย่างเดียว
> การจัดการสิทธิ์ควรสอดคล้องกับข้อมูลใน Supabase

---

# 🌿 Plant System

ต้นไม้แต่ละต้นมีข้อมูล เช่น:

* ชื่อ
* ราคา
* รูปภาพ
* รายละเอียด
* ข้อมูลการดูแล
* สถานะ
* QR Code

แนวคิดของระบบคือ:

```text
1 QR Code
     ↓
1 Plant
     ↓
ข้อมูลของต้นไม้นั้น
```

QR สามารถใช้เป็นจุดเชื่อมไปยังข้อมูลต้นไม้ในระบบ

---

# 🔀 Git Workflow

## 1. ดึง Code ล่าสุด

ก่อนเริ่มงาน:

```bash
git checkout main
git pull origin main
```

---

## 2. สร้าง Branch

ห้ามแก้ `main` โดยตรง

ตัวอย่าง:

```bash
git checkout -b feature/plant-detail
```

หรือ:

```bash
git checkout -b fix/login-error
```

ตั้งชื่อ Branch ให้สื่อความหมาย

ตัวอย่าง:

```text
feature/...
fix/...
chore/...
refactor/...
```

---

# 💾 Commit

ควรเขียน Commit ให้เข้าใจว่าแก้อะไร

ตัวอย่าง:

```bash
git add .
git commit -m "feat: add plant detail page"
```

หรือ:

```bash
git commit -m "fix: resolve login redirect issue"
```

ตัวอย่าง Prefix:

```text
feat     เพิ่มฟังก์ชัน
fix      แก้ Bug
refactor ปรับโครงสร้าง Code
chore    งานตั้งค่า/บำรุงรักษา
docs     แก้เอกสาร
```

---

# ⬆️ Push

หลังจากทำงาน:

```bash
git push -u origin feature/plant-detail
```

จากนั้นไปที่ GitHub และสร้าง:

**Pull Request → `main`**

---

# 🔍 Pull Request

ก่อน Merge ต้องตรวจสอบ:

* [ ] Code ทำงานตามที่ต้องการ
* [ ] ไม่มี Error
* [ ] `tsc --noEmit` ผ่าน
* [ ] `npm run build` ผ่าน
* [ ] ไม่ได้ Commit `.env`
* [ ] ไม่ได้เปิดเผย API Key
* [ ] ไม่ได้ทำให้ฟังก์ชันเดิมเสีย
* [ ] ตรวจสอบหน้าที่เกี่ยวข้องแล้ว

---

# 🚫 สิ่งที่ไม่ควรทำ

### ห้ามแก้ `main` โดยตรง

ให้ใช้ Branch + Pull Request

### ห้าม Commit Secret

เช่น:

```text
.env
GEMINI_API_KEY
Database password
Service Role Key
```

### ห้ามลบ Database Table โดยไม่แจ้งทีม

โดยเฉพาะ:

```text
profiles
user_roles
orders
order_items
reviews
plant_diagnoses
user_plants
```

### ห้ามแก้โครงสร้าง Database โดยไม่ตรวจสอบผลกระทบ

การเปลี่ยน Column / Table / RLS อาจทำให้เว็บไซต์ส่วนอื่นพังได้

### ห้ามแก้ไฟล์สำคัญแบบไม่ตรวจสอบ

โดยเฉพาะ:

```text
src/lib/store.tsx
src/lib/supabase.ts
src/lib/supabase-data.ts
src/lib/roles.ts
src/lib/ai.server.ts
```

---

# 🧑‍💻 วิธีเริ่มงานสำหรับสมาชิกใหม่

ทำตามลำดับนี้:

```text
1. ได้รับ GitHub Repository Access
            ↓
2. Clone Repository
            ↓
3. npm install
            ↓
4. ตั้งค่า Environment Variables
            ↓
5. npm run dev
            ↓
6. ทดลองเปิดเว็บไซต์
            ↓
7. อ่านโค้ดส่วนที่ได้รับมอบหมาย
            ↓
8. สร้าง Branch
            ↓
9. แก้ไข Code
            ↓
10. Test
            ↓
11. Push
            ↓
12. Pull Request
            ↓
13. Code Review
            ↓
14. Merge
```

---

# 🏁 เป้าหมายของทีม

เวลาพัฒนา AG winkkku ให้ยึดหลัก:

> **เพิ่มฟังก์ชันใหม่โดยไม่ทำลายฟังก์ชันเดิม**

ก่อนแก้ระบบสำคัญ ให้ตรวจสอบ:

```text
Frontend
   ↓
State / Business Logic
   ↓
Supabase
   ↓
Authentication / Authorization
   ↓
External Services
```

หากไม่แน่ใจว่าการแก้ไขจะกระทบส่วนใด ให้สร้าง Branch แยกและทดสอบก่อนเสมอ

---

# 📞 เมื่อเจอปัญหา

ก่อนถามทีม ให้ส่งข้อมูลเหล่านี้:

1. ทำอะไรอยู่
2. คาดหวังให้เกิดอะไร
3. เกิดอะไรขึ้นจริง
4. Error Message
5. ไฟล์ที่เกี่ยวข้อง
6. ขั้นตอนที่ทำให้เกิด Error

ตัวอย่าง:

```text
กำลังแก้หน้า Login

Expected:
Login สำเร็จแล้วไป /shop

Actual:
Login สำเร็จ แต่กลับไป /login

Error:
...

File:
src/routes/login.tsx
```

วิธีนี้จะช่วยให้ทีมแก้ปัญหาได้เร็วขึ้น

---

# 🌱 AG winkkku

**AG winkkku — ร้านต้นไม้ในมหาวิทยาลัย**

ระบบถูกพัฒนาเป็น Web Application และเชื่อมต่อกับ:

* GitHub
* Vercel
* Supabase
* Google Gemini

กรุณารักษาโครงสร้างระบบและความปลอดภัยของข้อมูลก่อนการแก้ไขทุกครั้ง
