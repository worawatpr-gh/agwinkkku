import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  Camera,
  Sparkles,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useStore } from "@/lib/store";
import { testAi } from "@/lib/ai";

export const Route = createFileRoute("/ai")({
  head: () => ({
    meta: [
      { title: "AI วิเคราะห์ต้นไม้ — Campus Green" },
      {
        name: "description",
        content:
          "ถ่ายรูปต้นไม้ของคุณ แล้วให้ AI ช่วยวิเคราะห์สุขภาพ ปัญหา และวิธีดูแลที่เหมาะสม",
      },
      {
        property: "og:title",
        content: "AI วิเคราะห์ต้นไม้ — Campus Green",
      },
      {
        property: "og:description",
        content:
          "อัปโหลดรูปต้นไม้แล้วให้ AI ช่วยวิเคราะห์สุขภาพและวิธีดูแล",
      },
    ],
  }),
  component: AiPage,
});

interface AiResult {
  detected_plant: string;
  health: string;
  problem: string;
  cause: string;
  recommendation: string;
}

function AiPage() {
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    user,
    diagnoses,
    saveDiagnosis,
  } = useStore();

  const [image, setImage] = useState<string>("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] =
    useState<AiResult | null>(null);

  const onPick = async (file: File) => {
    setResult(null);
    setAnalyzing(true);

    try {
      const imageData =
        await fileToDataUrl(file);

      setImage(imageData);

      const response = await testAi({
        data: {
          message: `
วิเคราะห์รูปต้นไม้สำหรับระบบ Campus Green

กรุณาตอบกลับเป็น JSON เท่านั้น โดยใช้โครงสร้าง:
{
  "detected_plant": "ชื่อต้นไม้ที่ตรวจพบ",
  "health": "สถานะสุขภาพ",
  "problem": "ปัญหาที่พบ",
  "cause": "สาเหตุที่เป็นไปได้",
  "recommendation": "คำแนะนำในการดูแล"
}

หากไม่สามารถระบุชนิดต้นไม้ได้ ให้ระบุว่า "ไม่สามารถระบุได้อย่างแน่ชัด"
ห้ามสร้างข้อมูลที่มองไม่เห็นจากรูป และหากไม่แน่ใจให้ระบุว่าไม่แน่ใจ
          `.trim(),
          image: imageData,
        },
      });

      const parsed =
        parseAiResult(response.message);

      setResult(parsed);

      toast.success(
        "วิเคราะห์รูปภาพสำเร็จ",
      );
    } catch (error) {
      console.error(error);

      toast.error(
        "ไม่สามารถวิเคราะห์รูปภาพได้ กรุณาลองใหม่อีกครั้ง",
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">
        AI วิเคราะห์ต้นไม้
      </h1>

      {/* ============================================================
          AI ANALYSIS
      ============================================================ */}

      <section className="card-soft flex flex-col items-center gap-3 border border-dashed border-border p-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Sparkles className="size-6" />
        </span>

        <p className="text-sm text-muted-foreground">
          ถ่ายรูปต้นไม้ของคุณ แล้วให้ AI ช่วยวิเคราะห์
        </p>

        {image && (
          <img
            src={image}
            alt="รูปต้นไม้ที่อัปโหลด"
            className="max-h-64 w-full rounded-2xl object-cover"
          />
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file =
              e.target.files?.[0];

            if (file) {
              void onPick(file);
            }
          }}
        />

        <Button
          className="rounded-xl"
          disabled={analyzing}
          onClick={() =>
            inputRef.current?.click()
          }
        >
          <Camera className="size-4" />

          {analyzing
            ? "กำลังวิเคราะห์…"
            : "📷 อัปโหลดรูป"}
        </Button>
      </section>

      {analyzing && (
        <p className="text-center text-sm text-muted-foreground">
          AI กำลังวิเคราะห์รูปภาพจริง…
        </p>
      )}

      {/* ============================================================
          CURRENT RESULT
      ============================================================ */}

      {result && (
        <section className="card-soft space-y-3 border border-border/60 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">
              ผลการวิเคราะห์
            </h2>

            <Badge variant="secondary">
              สุขภาพ: {result.health}
            </Badge>
          </div>

          <Separator />

          <Row
            label="ต้นไม้ที่ตรวจพบ"
            value={result.detected_plant}
          />

          <Row
            label="ปัญหาที่พบ"
            value={result.problem}
          />

          <Row
            label="สาเหตุ"
            value={result.cause}
          />

          <Row
            label="คำแนะนำ"
            value={result.recommendation}
          />

          <Button
            variant="outline"
            className="w-full rounded-xl"
            onClick={async () => {
              if (!result) {
                return;
              }

              if (!user) {
                window.location.href =
                  "/login";
                return;
              }

              try {
                await saveDiagnosis({
                  image,
                  ...result,
                });

                toast.success(
                  "บันทึกผลการวิเคราะห์แล้ว",
                );
              } catch (error) {
                console.error(error);

                toast.error(
                  "ไม่สามารถบันทึกผลการวิเคราะห์ได้",
                );
              }
            }}
          >
            บันทึกผลการวิเคราะห์
          </Button>
        </section>
      )}

      {/* ============================================================
          HISTORY
      ============================================================ */}

      {user && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <History className="size-5 text-primary" />

            <h2 className="text-lg font-semibold">
              ประวัติการวิเคราะห์
            </h2>
          </div>

          {diagnoses.length === 0 ? (
            <div className="card-soft border border-border/60 p-6 text-center">
              <p className="text-sm text-muted-foreground">
                ยังไม่มีประวัติการวิเคราะห์
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                เมื่อบันทึกผลการวิเคราะห์
                ประวัติจะปรากฏที่นี่
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {diagnoses.map((diagnosis) => (
                <article
                  key={diagnosis.id}
                  className="card-soft overflow-hidden border border-border/60"
                >
                  <div className="flex gap-4 p-4">
                    {diagnosis.image ? (
                      <img
                        src={diagnosis.image}
                        alt={
                          diagnosis.detected_plant
                        }
                        className="size-24 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex size-24 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                        <Sparkles className="size-6" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold">
                            {
                              diagnosis.detected_plant
                            }
                          </h3>

                          <p className="text-xs text-muted-foreground">
                            {formatDate(
                              diagnosis.created_at,
                            )}
                          </p>
                        </div>

                        <Badge variant="secondary">
                          {diagnosis.health}
                        </Badge>
                      </div>

                      <div className="space-y-1">
                        <p className="text-sm">
                          <span className="font-medium">
                            ปัญหา:
                          </span>{" "}
                          {diagnosis.problem}
                        </p>

                        <p className="text-sm">
                          <span className="font-medium">
                            คำแนะนำ:
                          </span>{" "}
                          {
                            diagnosis.recommendation
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function fileToDataUrl(
  file: File,
): Promise<string> {
  return new Promise(
    (resolve, reject) => {
      const reader =
        new FileReader();

      reader.onload = () => {
        if (
          typeof reader.result ===
          "string"
        ) {
          resolve(reader.result);
        } else {
          reject(
            new Error(
              "ไม่สามารถอ่านรูปภาพได้",
            ),
          );
        }
      };

      reader.onerror = () => {
        reject(
          reader.error ??
            new Error(
              "ไม่สามารถอ่านรูปภาพได้",
            ),
        );
      };

      reader.readAsDataURL(file);
    },
  );
}

function parseAiResult(
  message: string,
): AiResult {
  const cleaned = message
    .replace(
      /^```json\s*/i,
      "",
    )
    .replace(
      /^```\s*/i,
      "",
    )
    .replace(
      /\s*```$/i,
      "",
    )
    .trim();

  const parsed =
    JSON.parse(
      cleaned,
    ) as Partial<AiResult>;

  return {
    detected_plant:
      parsed.detected_plant ??
      "ไม่สามารถระบุได้",

    health:
      parsed.health ??
      "ไม่สามารถประเมินได้",

    problem:
      parsed.problem ??
      "ไม่สามารถประเมินได้",

    cause:
      parsed.cause ??
      "ไม่สามารถประเมินได้",

    recommendation:
      parsed.recommendation ??
      "ไม่สามารถให้คำแนะนำได้",
  };
}

function formatDate(
  value: string,
): string {
  return new Intl.DateTimeFormat(
    "th-TH",
    {
      dateStyle: "medium",
      timeStyle: "short",
    },
  ).format(new Date(value));
}

function Row({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground">
        {label}
      </p>

      <p className="text-sm">
        {value}
      </p>
    </div>
  );
}