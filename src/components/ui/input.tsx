import * as React from "react";
import { Upload, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { uploadPlantImage } from "@/lib/supabase-data";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, placeholder, value, onChange, ...props }, ref) => {
    const isPlantImageUrlField = placeholder === "https://..." && !type;
    const fileInputRef = React.useRef<HTMLInputElement | null>(null);
    const uploadIdRef = React.useRef(crypto.randomUUID());
    const [preview, setPreview] = React.useState(
      typeof value === "string" ? value : "",
    );
    const [isUploading, setIsUploading] = React.useState(false);

    React.useEffect(() => {
      if (!isPlantImageUrlField) return;
      if (typeof value === "string" && value && !value.startsWith("blob:")) {
        setPreview(value);
      }
    }, [value, isPlantImageUrlField]);

    React.useEffect(() => {
      return () => {
        if (preview.startsWith("blob:")) {
          URL.revokeObjectURL(preview);
        }
      };
    }, [preview]);

    const handleFileChange = async (
      event: React.ChangeEvent<HTMLInputElement>,
    ) => {
      const file = event.target.files?.[0];
      event.target.value = "";

      if (!file) return;

      if (!file.type.startsWith("image/")) {
        toast.error("กรุณาเลือกไฟล์รูปภาพเท่านั้น");
        return;
      }

      if (file.size > MAX_IMAGE_SIZE) {
        toast.error("ขนาดรูปภาพต้องไม่เกิน 5 MB");
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      setPreview(objectUrl);
      setIsUploading(true);

      try {
        const publicUrl = await uploadPlantImage(file, uploadIdRef.current);

        const syntheticEvent = {
          target: { value: publicUrl },
          currentTarget: { value: publicUrl },
        } as React.ChangeEvent<HTMLInputElement>;

        onChange?.(syntheticEvent);
        setPreview(publicUrl);
        toast.success("อัปโหลดรูปภาพเรียบร้อยแล้ว");
      } catch (error) {
        console.error("Upload plant image ไม่สำเร็จ:", error);
        setPreview(typeof value === "string" ? value : "");
        toast.error("อัปโหลดรูปภาพไม่สำเร็จ กรุณาตรวจสอบ Supabase Storage");
      } finally {
        setIsUploading(false);
        URL.revokeObjectURL(objectUrl);
      }
    };

    if (isPlantImageUrlField) {
      return (
        <div className={cn("space-y-3", className)}>
          <div className="overflow-hidden rounded-lg border bg-muted">
            {preview ? (
              <img
                src={preview}
                alt="ตัวอย่างรูปต้นไม้"
                className="h-48 w-full object-cover"
                onError={() => setPreview("")}
              />
            ) : (
              <div className="flex h-48 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <ImageIcon className="h-10 w-10" />
                <span>ยังไม่มีรูปต้นไม้</span>
              </div>
            )}
          </div>

          <input
            ref={(node) => {
              fileInputRef.current = node;
              if (typeof ref === "function") ref(node);
              else if (ref) ref.current = node;
            }}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={isUploading}
            className="hidden"
            {...props}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            <Upload className="mr-2 h-4 w-4" />
            {isUploading ? "กำลังอัปโหลด..." : "เลือกไฟล์รูปภาพ"}
          </button>

          <p className="text-xs text-muted-foreground">
            รองรับไฟล์รูปภาพ ขนาดไม่เกิน 5 MB
          </p>
        </div>
      );
    }

    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
