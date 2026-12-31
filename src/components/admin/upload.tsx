"use client";
import { useId, useState } from "react";
import { uploadMedia } from "@/lib/firebase-client";

const rules = {
  image: { accept: "image/jpeg,image/png,image/webp,image/avif", max: 10, text: "JPG, PNG, WebP or AVIF, up to 10 MB" },
  video: { accept: "video/mp4,video/webm", max: 60, text: "MP4 or WebM, up to 60 MB" },
};

export function UploadButton({ kind, folder, label, onDone }: { kind: keyof typeof rules; folder: string; label: string; onDone: (url: string) => void }) {
  const id = useId();
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const rule = rules[kind];
  return (
    <div>
      <label htmlFor={id} className={`btn btn-line-ink has-[:focus-visible]:outline-2 ${progress === null ? "cursor-pointer" : "pointer-events-none opacity-60"}`}>
        {progress === null ? label : `Uploading, ${progress}%`}
        <input id={id} type="file" className="sr-only" accept={rule.accept} disabled={progress !== null}
          onChange={async (e) => {
            const input = e.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            setError("");
            if (!rule.accept.split(",").includes(file.type) || file.size >= rule.max * 1024 * 1024) setError(`Choose a ${rule.text} file.`);
            else {
              setProgress(0);
              try {
                onDone(await uploadMedia(file, folder, setProgress));
              } catch {
                setError("The upload was refused or interrupted. Check that Storage is set up and its rules are deployed.");
              }
              setProgress(null);
            }
            input.value = "";
          }}
        />
      </label>
      <p className="mt-1 text-[0.95rem] text-ink/75">{rule.text}</p>
      {error && <p role="alert" className="text-wine">{error}</p>}
    </div>
  );
}
