"use client";
import { useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { ImagePlus } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
export default function FileUploader({
  fieldChange,
  mediaUrl,
  mediaType = "image",
}: {
  fieldChange: (files: File[]) => void;
  mediaUrl: string;
  mediaType?: "image" | "video" | "text";
}) {
  const { toast } = useToast(),
    [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState(mediaUrl);
  useEffect(() => {
    if (!file) {
      setPreview(mediaUrl);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file, mediaUrl]);
  const { getRootProps, getInputProps } = useDropzone({
    multiple: false,
    maxSize: 50 * 1024 * 1024,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
      "video/mp4": [".mp4"],
      "video/webm": [".webm"],
    },
    validator: (file) =>
      file.type.startsWith("image/") && file.size > 10 * 1024 * 1024
        ? { code: "image-size", message: "Photos must be under 10 MB." }
        : null,
    onDrop: (accepted) => {
      if (accepted[0]) {
        setFile(accepted[0]);
        fieldChange(accepted);
      }
    },
    onDropRejected: () =>
      toast({
        title: "Choose a photo under 10 MB or an MP4/WebM video under 50 MB.",
        variant: "destructive",
      }),
  });
  const video = file ? file.type.startsWith("video/") : mediaType === "video";
  return (
    <div>
      <div {...getRootProps()} className="media-dropzone">
        <input {...getInputProps()} aria-label="Choose a photo or video" />
        {preview ? (
          <>
            {video ? (
              <video
                src={preview}
                className="upload-preview"
                muted
                playsInline
                preload="metadata"
              />
            ) : (
              <img
                src={preview}
                className="upload-preview"
                alt="Selected media preview"
              />
            )}
            <p>Click or drop a file to replace</p>
          </>
        ) : (
          <>
            <ImagePlus size={38} />
            <h3>A little visual goes a long way.</h3>
            <p>Drop a photo or video here, or click to choose.</p>
            <small>
              JPG, PNG, WebP &middot; 10 MB / MP4, WebM &middot; 50 MB
            </small>
          </>
        )}
      </div>
      {file && (
        <button
          type="button"
          className="muted mt-3"
          onClick={() => {
            setFile(null);
            fieldChange([]);
          }}>
          Remove selected file
        </button>
      )}
      <p className="muted text-xs mt-3">
        Optional. Photos are resized and compressed before uploading.
      </p>
    </div>
  );
}
