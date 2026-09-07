# agwinkku

สร้าง Web Application ชื่อ Campus Green สำหรับร้านขายต้นไม้ในมหาวิทยาลัย โดยมีแนวคิดเป็น Smart Plant E-commerce ที่ผสมผสาน E-commerce, Plant Care, AI และ Data Analytics

1. Technology

สร้างแอปเป็น Modern Responsive Web Application โดยเน้น Mobile-first

ใช้:

React

TypeScript

Tailwind CSS

shadcn/ui

Supabase สำหรับ Database และ Authentication

ใช้ Lucide Icons

สร้าง Component ให้สามารถนำกลับมาใช้ซ้ำได้

ออกแบบ UI ให้ดูทันสมัย สะอาด เป็นมิตรกับธรรมชาติ และเหมาะกับนักศึกษามหาวิทยาลัย

ใช้โทนสี:

Forest Green

Sage Green

Cream

White

สี Accent เล็กน้อยสำหรับสถานะและปุ่ม

ใช้ภาษาไทยเป็นหลัก



2. Navigation

บน Mobile ให้มี Bottom Navigation 5 เมนู:

หน้าแรก

ร้านต้นไม้

ต้นไม้ของฉัน

AI

โปรไฟล์

บน Desktop ให้เปลี่ยนเป็น Sidebar Navigation



3. Home Page

สร้างหน้าแรกที่ประกอบด้วย:

Header

แสดง:

Logo Campus Green

ข้อความต้อนรับ เช่น “สวัสดีครับ 👋”

Notification icon

Profile avatar

Search

ช่องค้นหา:
“ค้นหาต้นไม้ที่คุณสนใจ…”

Banner

สร้าง Promotional Banner เช่น:

“เปลี่ยนห้องธรรมดาให้เป็นพื้นที่สีเขียว 🌱”

ปุ่ม:
“เลือกซื้อต้นไม้”

Recommended Plants

แสดง Card ต้นไม้ เช่น:

Monstera

Snake Plant

ZZ Plant

Pothos

แต่ละ Card มี:

รูปต้นไม้

ชื่อ

ราคา

ระดับความยากในการดูแล

ปุ่มเพิ่มลงตะกร้า

Smart Recommendation

สร้าง Section:

“ต้นไม้ที่เหมาะกับคุณ”

แสดงคำแนะนำจากข้อมูล:

ระดับแสง

เวลาในการดูแล

งบประมาณ

ประสบการณ์เลี้ยงต้นไม้

Today’s Care

แสดง:

“วันนี้คุณมีต้นไม้ที่ต้องดูแล 2 ต้น”

Card:

ชื่อต้นไม้

รูป

งานที่ต้องทำ

ปุ่ม “ทำแล้ว”



4. Plant Shop

สร้างหน้าร้านต้นไม้

ด้านบนมี:

Search

Filter

Sort

Filter:

ประเภทต้นไม้

ราคา

ระดับความยาก

ความต้องการแสง

ขนาด

แสดงสินค้าเป็น Grid

Plant Card ต้องมี:

รูป

ชื่อ

ราคา

Rating

จำนวนรีวิว

ระดับความยาก

ปุ่ม Add to Cart



5. Plant Detail

เมื่อกดต้นไม้ ให้เปิดหน้า Detail

แสดง:

รูปภาพขนาดใหญ่

ชื่อต้นไม้

ราคา

Rating

จำนวนรีวิว

คำอธิบาย

Plant Information

แสดงข้อมูล:

แสง:
รำไร ☀️

การรดน้ำ:
2–3 ครั้ง/สัปดาห์ 💧

ความยาก:
ง่าย 🌱

ขนาด:
กระถาง 6 นิ้ว

Care Guide

แสดง:

การรดน้ำ

แสง

ดิน

ปุ๋ย

อุณหภูมิ

ปุ่ม:
“เพิ่มลงตะกร้า”



6. Shopping Cart

สร้าง Cart Page

แสดงรายการ:

รูปต้นไม้

ชื่อ

ราคา

จำนวน

เพิ่ม/ลดจำนวน

ลบสินค้า

แสดง:

Subtotal
Shipping
Total

ปุ่ม:

“ดำเนินการชำระเงิน”



7. Checkout

สร้าง Checkout Page

มี:

ข้อมูลผู้ซื้อ:

ชื่อ

เบอร์โทร

สถานที่รับสินค้าในมหาวิทยาลัย

วิธีรับสินค้า:

รับที่ร้าน

ส่งภายในมหาวิทยาลัย

วิธีชำระเงิน:

QR Payment

เงินสด

แสดง Order Summary

ปุ่ม:
“ยืนยันคำสั่งซื้อ”

หลังสั่งซื้อสำเร็จให้แสดง Success Page:

“สั่งซื้อสำเร็จ 🎉”

พร้อม Order ID



8. My Plants

สร้างหน้า “ต้นไม้ของฉัน”

แสดงต้นไม้ที่ผู้ใช้ซื้อหรือเพิ่มเข้าระบบ

แต่ละ Card:

รูปต้นไม้

ชื่อต้นไม้

วันที่เริ่มเลี้ยง

Health Status

วันที่รดน้ำล่าสุด

วันที่ต้องรดน้ำครั้งถัดไป

ตัวอย่าง:

🪴 น้องมอน
Monstera

สุขภาพ:
ดี

💧 รดน้ำครั้งต่อไป:
วันนี้

ปุ่ม:
“ดูแลต้นไม้”



9. Plant Care

เมื่อกดต้นไม้ ให้แสดงรายละเอียดการดูแล

แสดง:

Watering

รดน้ำล่าสุด:
4 กันยายน 2026

ครั้งถัดไป:
6 กันยายน 2026

ปุ่ม:
“💧 รดน้ำแล้ว”

Fertilizer

ใส่ปุ๋ยครั้งล่าสุด:
1 กันยายน 2026

ครั้งถัดไป:
1 ตุลาคม 2026

ปุ่ม:
“ใส่ปุ๋ยแล้ว”

Care History

สร้าง Timeline:

04/09
รดน้ำ

01/09
ใส่ปุ๋ย

28/08
รดน้ำ



10. AI Plant Diagnosis

สร้างหน้า “วิเคราะห์ต้นไม้ด้วย AI”

มีพื้นที่สำหรับ Upload รูปภาพ

ข้อความ:

“ถ่ายรูปต้นไม้ของคุณ แล้วให้ AI ช่วยวิเคราะห์”

ปุ่ม:
“📷 อัปโหลดรูป”

หลัง Upload ให้แสดงผลลัพธ์จำลอง:

Plant detected:
Monstera

Health:
Good

Possible Problem:
ใบเริ่มเหลืองเล็กน้อย

Possible Cause:
ได้รับน้ำมากเกินไป

Recommendation:
ลดความถี่ในการรดน้ำ และตรวจสอบความชื้นของดิน

ให้มีปุ่ม:
“บันทึกผลการวิเคราะห์”

หมายเหตุ:
ใน Prototype ให้ใช้ Mock AI Result ก่อน ยังไม่ต้องเชื่อม AI API จริง



11. QR Code

เพิ่มฟังก์ชัน QR Code

ใน Plant Detail ให้มีปุ่ม:

“ดูแลต้นไม้นี้ด้วย QR”

เมื่อกดให้แสดง QR Code ของต้นไม้

เมื่อ Scan QR Code ให้เปิดหน้า Plant Care ของต้นไม้นั้น



12. Profile

สร้างหน้า Profile

แสดง:

ชื่อผู้ใช้
Email

เมนู:

ข้อมูลส่วนตัว

คำสั่งซื้อของฉัน

ต้นไม้ของฉัน

แต้มสะสม

การแจ้งเตือน

ตั้งค่า

Logout



13. Order History

สร้างหน้าประวัติคำสั่งซื้อ

แต่ละ Order แสดง:

Order ID
วันที่
รายการสินค้า
ยอดรวม
สถานะ

สถานะ:

รอชำระเงิน

กำลังเตรียมสินค้า

พร้อมรับ

สำเร็จ

ยกเลิก



14. Review

หลังจาก Order สำเร็จ ให้ผู้ใช้สามารถรีวิวต้นไม้ได้

แสดง:

⭐ Rating 1–5

Comment

Upload รูปภาพ

รีวิวควรเชื่อมกับสินค้าที่ผู้ใช้ซื้อจริง



15. Admin Dashboard

สร้างหน้า Admin Dashboard แยกจาก User

Dashboard แสดง:

Summary Cards

ยอดขายวันนี้
จำนวนคำสั่งซื้อ
จำนวนลูกค้า
จำนวนต้นไม้ที่ขาย

Sales Chart

กราฟยอดขายรายวัน

Best Selling Plants

แสดงต้นไม้ขายดี 5 อันดับแรก

Inventory

แสดง:

สินค้า

Stock

จำนวนที่ขาย

Status

ถ้า Stock ต่ำกว่า 5 ให้แสดง:

“Low Stock”

Recent Orders

แสดงคำสั่งซื้อล่าสุด



16. Database Structure

เตรียมโครงสร้างให้รองรับ Supabase โดยใช้ Tables:

users
plants
plant_care_info
orders
order_items
user_plants
care_logs
reviews
plant_diagnoses
notifications

ความสัมพันธ์หลัก:

users
→ orders
→ order_items
→ plants

users
→ user_plants
→ plants

user_plants
→ care_logs

plants
→ plant_care_info

users
→ reviews
→ plants

user_plants
→ plant_diagnoses

ใช้ Primary Key และ Foreign Key อย่างถูกต้อง



17. Sample Data

สร้าง Mock Data สำหรับ Prototype อย่างน้อย 8 ต้น:

Monstera

Snake Plant

Pothos

ZZ Plant

Peace Lily

Rubber Plant

Philodendron

Cactus

แต่ละต้นต้องมี:

ชื่อ

ราคา

รูปภาพ

Category

Description

Light Requirement

Watering Frequency

Difficulty

Stock

Rating



18. UX Requirements

ต้องออกแบบให้:

Mobile-first

Responsive

Navigation ใช้งานง่าย

Card มีมุมโค้ง

มีพื้นที่ว่างเพียงพอ

Typography อ่านง่าย

มี Loading State

มี Empty State

มี Error State

มี Success Notification

มี Confirmation Dialog ก่อนลบข้อมูล

ใช้ Animation เล็กน้อยเพื่อให้ UI ดูมีชีวิต แต่ไม่ต้องเยอะจนรบกวนการใช้งาน



19. Important

อย่าสร้างเพียง Static UI

ให้สร้าง Component และโครงสร้าง Application ที่สามารถเชื่อม Database ได้จริงในภายหลัง

แยก User และ Admin Role

เตรียมระบบ Authentication

ห้ามใส่ข้อมูลจริงหรือ API Key ลงใน Frontend

เริ่มต้นด้วย Mock Data ได้ แต่โครงสร้างต้องพร้อมสำหรับเชื่อม Supabase

เป้าหมายคือสร้าง Prototype ที่สามารถพัฒนาต่อเป็น Production Web Application ได้

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://agwinkkku.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/289e1da1-5993-4a0b-8097-99a1cf0d7c4f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
