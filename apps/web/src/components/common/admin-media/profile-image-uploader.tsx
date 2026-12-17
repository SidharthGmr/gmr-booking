"use client";

import React, { useState, useRef, DragEvent } from "react";
import { Camera, Loader2, Trash2, Link as LinkIcon, User } from "lucide-react";
import { CameraCaptureDialog, openNativeCamera, useCameraAvailability } from "@/components/common/admin-media/camera-capture";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useImageUpload } from "@/hooks/service-hooks/useMediaService";
import { cn } from "@/lib/utils";

interface ProfileImageUploaderProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  /** Hide the "paste a URL" field, for compact placements where only the avatar fits. */
  showUrlInput?: boolean;
  /** Sub-folder the image is filed under, inside the signed-in admin's own media folder.
   *  Created on first upload. Leave unset to drop it straight into that folder. */
  folder?: string;
  /** Upload route. Leave unset for the ADMIN-only media library; the portals pass
   *  /api/profile-image, which any signed-in account may use for its own avatar. */
  endpoint?: string;
}

export function ProfileImageUploader({ value, onChange, className, showUrlInput = true, folder, endpoint }: ProfileImageUploaderProps) {
  const { uploadUrl, isUploading } = useImageUpload({ ...(folder ? { folder } : {}), ...(endpoint ? { endpoint } : {}) });
  const [isDragging, setIsDragging] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const cameraMode = useCameraAvailability();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (file: File) => {
    const url = await uploadUrl(file);
    if (url) {
      onChange(url);
      toast.success("Profile image uploaded successfully");
    }
    return !!url;
  };

  const takePhoto = async () => {
    if (cameraMode === "native") {
      const file = await openNativeCamera("user");
      if (file) await handleUpload(file);
      return;
    }
    setCameraOpen(true);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUpload(e.dataTransfer.files[0]);
    }
  };

  const handleRemove = () => {
    onChange("");
    toast.success("Profile image URL cleared");
  };

  return (
    <div className={cn("flex flex-col items-center gap-6 w-full max-w-md mx-auto", className)}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => e.target.files && e.target.files[0] && handleUpload(e.target.files[0])}
        accept="image/*"
        className="hidden"
      />

      <div className="relative group">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "relative h-32 w-32 rounded-full border-4 border-background shadow-xl overflow-hidden cursor-pointer bg-muted flex items-center justify-center transition-all duration-300 ring-2 ring-primary/10 group-hover:ring-primary/45 group-hover:scale-105",
            isDragging && "ring-primary scale-105 border-primary/50"
          )}
        >
          {value ? (
            <img src={value} alt="Profile" className="h-full w-full object-cover" />
          ) : (
            <User className="h-14 w-14 text-muted-foreground/60" />
          )}

          {/* Hover Overlay */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-1.5 text-white">
            <Camera className="h-6 w-6 transform translate-y-1 group-hover:translate-y-0 transition-transform duration-300" />
            <span className="text-[10px] font-semibold tracking-wide uppercase">Change Photo</span>
          </div>

          {/* Loading Indicator */}
          {isUploading && (
            <div className="absolute inset-0 bg-background/80 backdrop-blur-[2px] flex items-center justify-center">
              <Loader2 className="h-8 w-8 text-primary animate-spin" />
            </div>
          )}
        </div>

        {cameraMode && cameraMode !== "none" && !isUploading && (
          <Button
            type="button"
            variant="secondary"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              void takePhoto();
            }}
            className="absolute -bottom-1 -left-1 h-8 w-8 rounded-full shadow-md scale-90 hover:scale-100 transition-transform"
            title="Take Photo"
          >
            <Camera className="h-4 w-4" />
          </Button>
        )}

        {value && !isUploading && (
          <Button
            type="button"
            variant="destructive"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              handleRemove();
            }}
            className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full shadow-md scale-90 hover:scale-100 transition-transform"
            title="Remove Photo"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      {cameraOpen && (
        <CameraCaptureDialog
          isOpen={cameraOpen}
          onClose={() => setCameraOpen(false)}
          label="profile photo"
          facingMode="user"
          busy={isUploading}
          onCapture={async (file) => {
            const uploaded = await handleUpload(file);
            if (uploaded) setCameraOpen(false);
            return uploaded;
          }}
        />
      )}

      {/* Manual URL Input Option */}
      {showUrlInput && (
      <div className="w-full space-y-2">
        <div className="flex items-center gap-2">
          <LinkIcon className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">Or paste image URL directly:</span>
        </div>
        <Input
          type="url"
          placeholder="https://example.com/avatar.jpg"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 text-xs focus-visible:ring-1"
        />
      </div>
      )}
    </div>
  );
}
