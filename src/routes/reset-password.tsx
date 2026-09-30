import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const checkSession = async () => {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (!mounted) return;
      if (sessionError || !data.session) {
        setError("ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่");
      } else {
        setReady(true);
      }
      setChecking(false);
    };
    checkSession();
    return () => { mounted = false; };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (password !== confirmPassword) {
      setError("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
      return;
    }
    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        console.error("RESET PASSWORD ERROR:", updateError);
        setError("ไม่สามารถเปลี่ยนรหัสผ่านได้ กรุณาขอลิงก์ใหม่");
        return;
      }
      await supabase.auth.signOut();
      navigate({ to: "/login" });
    } catch (err) {
      console.error("RESET PASSWORD ERROR:", err);
      setError("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return <main className="min-h-screen bg-background flex items-center justify-center px-4"><p className="text-sm text-muted-foreground">กำลังตรวจสอบลิงก์...</p></main>;
  }

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-block"><h1 className="text-3xl font-bold text-primary">AG winkkku</h1></Link>
          <p className="mt-2 text-muted-foreground">ตั้งรหัสผ่านใหม่</p>
        </div>
        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-center">สร้างรหัสผ่านใหม่</h2>
          {!ready ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
              <Link to="/forgot-password" className="block w-full rounded-lg bg-primary px-4 py-2.5 text-center font-medium text-primary-foreground">ขอลิงก์ใหม่</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="text-sm font-medium">รหัสผ่านใหม่</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="อย่างน้อย 6 ตัวอักษร" autoComplete="new-password"
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2.5 outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="text-sm font-medium">ยืนยันรหัสผ่านใหม่</label>
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่านอีกครั้ง" autoComplete="new-password"
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2.5 outline-none focus:ring-2 focus:ring-primary" />
              </div>
              {error && <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>}
              <button type="submit" disabled={loading}
                className="w-full rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? "กำลังบันทึกรหัสผ่าน..." : "ตั้งรหัสผ่านใหม่"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
