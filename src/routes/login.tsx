import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();

    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setError("กรุณากรอกอีเมลและรหัสผ่าน");
      return;
    }

    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (loginError || !data.user) {
        setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
        return;
      }

      // ตรวจสอบว่าอีเมลได้รับการยืนยันแล้วหรือยัง
      if (!data.user.email_confirmed_at) {
        await supabase.auth.signOut();
        setError("กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ");
        return;
      }

      // ดึง role จาก Supabase
      const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .limit(1)
        .maybeSingle();

      if (roleError) {
        await supabase.auth.signOut();
        setError("ไม่สามารถตรวจสอบสิทธิ์ผู้ใช้ได้");
        return;
      }

      const role = roleData?.role ?? "customer";

      if (role === "admin") {
        navigate({ to: "/admin/dashboard" });
        return;
      }

      if (role === "staff") {
        navigate({ to: "/staff/dashboard" });
        return;
      }

      navigate({ to: "/" });
    } catch (err) {
      console.error("LOGIN ERROR:", err);
      setError("เกิดข้อผิดพลาดในการเข้าสู่ระบบ");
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

          <p className="mt-2 text-muted-foreground">
            ร้านต้นไม้สำหรับคนในมหาวิทยาลัย
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-center">
            เข้าสู่ระบบ
          </h2>

          <p className="mt-2 text-center text-sm text-muted-foreground">
            เข้าสู่ระบบเพื่อจัดการต้นไม้และคำสั่งซื้อของคุณ
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-medium">
                อีเมล
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                autoComplete="email"
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2.5 outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="text-sm font-medium">
                รหัสผ่าน
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2.5 outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {error && (
              <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "กำลังเข้าสู่ระบบ..."
                : "เข้าสู่ระบบ"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            <Link\n              to="/forgot-password"\n              className="font-medium text-primary hover:underline"\n            >\n              ลืมรหัสผ่าน?\n            </Link>\n          </div>\n\n          <div className="mt-6 text-center text-sm text-muted-foreground">\n            ยังไม่มีบัญชี?{" "}
            <Link
              to="/register"
              className="font-medium text-primary hover:underline"
            >
              สมัครสมาชิก
            </Link>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="text-sm text-muted-foreground hover:text-primary"
          >
            ← กลับหน้าหลัก
          </Link>
        </div>
      </div>
    </main>
  );
}