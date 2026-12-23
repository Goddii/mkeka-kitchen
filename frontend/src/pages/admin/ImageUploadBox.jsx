import { useRef, useState } from "react";
import { ImagePlus, Loader2, RefreshCw } from "lucide-react";
import { api, apiError } from "../../api/client";
import { useToast } from "../../components/Toast";

const MAX_BYTES = 5 * 1024 * 1024;

/** Upload box for dish photos. Uploads to Cloudinary via the backend and returns the image URL. */
export default function ImageUploadBox({ value, onChange, onBusyChange }) {
  const { toast } = useToast();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const setBusyState = (next) => {
    setBusy(next);
    onBusyChange?.(next);
  };

  const upload = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Choose an image file (JPG, PNG, WEBP or GIF).", "error");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast("Image is too large. Use an image under 5 MB.", "error");
      return;
    }
    setBusyState(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const { data } = await api.post("/admin/uploads/image", body);
      onChange(data.url);
      toast("Photo uploaded.");
    } catch (err) {
      toast(apiError(err, "Could not upload the photo."), "error");
    } finally {
      setBusyState(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const openPicker = () => {
    if (!busy) inputRef.current?.click();
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => upload(e.target.files?.[0])}
      />
      {value ? (
        <div className="overflow-hidden rounded-card border border-stone-200 bg-cream">
          <div className="relative aspect-[16/9] w-full">
            <img src={value} alt="Dish preview" className="h-full w-full object-cover" />
            {busy && (
              <span className="absolute inset-0 flex items-center justify-center bg-ink/50 text-xs font-bold text-ivory">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-black/5 bg-ivory px-3 py-2">
            <p className="truncate text-[11px] text-stone" title={value}>
              Photo saved on Cloudinary
            </p>
            <button
              type="button"
              onClick={openPicker}
              disabled={busy}
              className="flex shrink-0 items-center gap-1.5 rounded-pill bg-black/5 px-3 py-1.5 text-xs font-bold text-ink transition-colors duration-150 hover:bg-black/10 active:scale-[0.98] disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Change photo
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!busy) upload(e.dataTransfer.files?.[0]);
          }}
          disabled={busy}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed px-4 py-9 text-center transition-colors duration-150 ${
            dragging ? "border-gold bg-gold/10" : "border-stone-300 bg-cream hover:border-gold hover:bg-gold/5"
          } disabled:opacity-60 active:scale-[0.99]`}
        >
          {busy ? (
            <>
              <Loader2 className="h-7 w-7 animate-spin text-gold" />
              <span className="text-sm font-bold text-ink">Uploading photo...</span>
            </>
          ) : (
            <>
              <ImagePlus className="h-7 w-7 text-gold" />
              <span className="text-sm font-bold text-ink">Click to add a dish photo</span>
              <span className="text-[11px] text-stone">or drag an image here · JPG, PNG or WEBP · up to 5 MB</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
