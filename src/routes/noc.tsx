import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getNoc } from "@/lib/noc.functions";
import { NocWallboard } from "@/components/monitoring/NocWallboard";
import { rememberedAdmin } from "@/lib/remembered-admin";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/noc")({
  head: () => ({
    meta: [
      { title: "غرفة عمليات أكتس | ACTES NOC" },
      {
        name: "description",
        content: "غرفة عمليات أكتس لمراقبة المحطات والمدن والمنشآت الحيوية من القراءات المسجلة.",
      },
      { property: "og:title", content: "غرفة عمليات أكتس" },
      { property: "og:description", content: "مركز المراقبة الموحد لشبكة محطات أكتس." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: NocPage,
});
function NocPage() {
  const get = useServerFn(getNoc);
  const [password, setPassword] = useState(""),
    [access, setAccess] = useState<{
      pw: string;
      initial: Awaited<ReturnType<typeof getNoc>>;
    } | null>(null);
  useEffect(() => {
    setPassword(rememberedAdmin() ?? "");
  }, []);
  const enter = useMutation({
    mutationFn: () => get({ data: { pw: password } }),
    onSuccess: (initial) => setAccess({ pw: password, initial }),
  });
  if (access)
    return (
      <NocWallboard
        pw={access.pw}
        initial={access.initial}
        onLogout={() => {
          setAccess(null);
          setPassword("");
        }}
      />
    );
  return (
    <main dir="rtl" className="noc-screen noc-gate">
      <form
        className="noc-panel"
        onSubmit={(e) => {
          e.preventDefault();
          enter.mutate();
        }}
      >
        <span className="noc-eyebrow">ACTES NOC</span>
        <h1>غرفة عمليات أكتس</h1>
        <p>شاشة الإدارة الموحدة للمحطات والمنشآت الحيوية</p>
        <label htmlFor="noc-password">كلمة مرور المسؤول</label>
        <input
          id="noc-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          maxLength={200}
        />
        <Button type="submit" disabled={!password || enter.isPending}>
          {enter.isPending ? "جارٍ التحقق وتحميل المحطات..." : "فتح غرفة العمليات"}
        </Button>
        {enter.isError && <p role="alert">تعذر الدخول؛ تحقق من كلمة المرور والاتصال.</p>}
        <Link to="/">الرجوع للرئيسية</Link>
      </form>
    </main>
  );
}
