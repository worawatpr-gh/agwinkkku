import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/forgot-password")({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSent(false);
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("กรุณากรอกอีเมล");
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        normalizedEmail,
        { redirectTo: window.location.origin + "/reset-password" },
      );

      if (resetError) {
        console.error("FORGOT PASSWORD ERROR:", resetError);
        setError("ไม่สามารถส่งลิงก์รีเซ็ตรหัสผ่านได้ กรุณาลองใหม่อีกครั้ง");
        return;
      }
      setSent(true);
    } catch (err) {
      console.error("FORGOT PASSWORD ERROR:", err);
      setError("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-block">
            <h1 className="text-3xl font-bold text-primary">AG winkkku</h1>
          </Link>
          <p className="mt-2 text-muted-foreground">รีเซ็ตรหัสผ่านบัญชีของคุณ</p>
        </div>
        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-center">ลืมรหัสผ่าน</h2>
          {sent ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-lg bg-primary/10 px-4 py-3 text-sm text-primary">
                หากอีเมลนี้มีบัญชีอยู่ ระบบได้ส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปให้แล้ว กรุณาตรวจสอบกล่องจดหมายและโฟลเดอร์ Spam
              </div>
              <Link to="/login" className="block w-full rounded-lg bg-primary px-4 py-2.5 text-center font-medium text-primary-foreground">
                กลับเข้าสู่ระบบ
              </Link>
            </div>
          ) : (
            <>
              <p className="mt-2 text-center text-sm text-muted-foreground">
                กรอกอีเมลที่ใช้สมัครสมาชิก แล้วเราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้คุณ
              </p>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="text-sm font-medium">อีเมล</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@email.com" autoComplete="email"
                    className="mt-1 w-full rounded-lg border bg-background px-3 py-2.5 outline-none focus:ring-2 focus:ring-primary" />
                </div>
                {error && <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>}
                <button type="submit" disabled={loading}
                  className="w-full rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
                  {loading ? "กำลังส่งลิงก์..." : "ส่งลิงก์รีเซ็ตรหัสผ่าน"}
                </button>
              </form>
              <div className="mt-6 text-center">
                <Link to="/login" className="text-sm text-muted-foreground hover:text-primary">← กลับเข้าสู่ระบบ</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
