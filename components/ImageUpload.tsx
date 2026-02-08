"use client";

import { Image as IKImage, ImageKitProvider, upload, ImageKitAbortError, ImageKitInvalidRequestError, ImageKitServerError, ImageKitUploadNetworkError } from "@imagekit/next";
import config from "@/lib/config";
import { useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const {
    env: {
        imagekit: { urlEndpoint },
    },
} = config;

const authenticator = async () => {
    try {
        const response = await fetch(`${config.env.apiEndpoint}/api/imagekit`);

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(
                `Request failed with status ${response.status}: ${errorText}`,
            );
        }

        const data = await response.json();
        const { signature, expire, token, publicKey } = data;
        return { token, expire, signature, publicKey };
    } catch (error: any) {
        throw new Error(`Authentication request failed: ${error.message}`);
    }
};

interface Props {
    type: "image" | "video";
    accept: string;
    placeholder: string;
    folder: string;
    variant: "dark" | "light";
    onFileChange?: (filePath: string) => void;
    value?: string;
}

const FileUpload = ({
    type,
    accept,
    placeholder,
    folder,
    variant,
    onFileChange,
    value,
}: Props) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const abortController = useRef(new AbortController());
    const [file, setFile] = useState<{ filePath: string | null }>({
        filePath: value ?? null,
    });
    const [progress, setProgress] = useState(0);

    const styles = {
        button:
            variant === "dark"
                ? "bg-dark-300"
                : "bg-light-600 border-gray-100 border",
        placeholder: variant === "dark" ? "text-light-100" : "text-slate-500",
        text: variant === "dark" ? "text-light-100" : "text-dark-400",
    };

    const onValidate = (file: File) => {
        if (type === "image") {
            if (file.size > 20 * 1024 * 1024) {
                toast.error("File size too large", {
                    description: "Please upload a file that is less than 20MB in size",
                });
                return false;
            }
        } else if (type === "video") {
            if (file.size > 50 * 1024 * 1024) {
                toast.error("File size too large", {
                    description: "Please upload a file that is less than 50MB in size",
                });
                return false;
            }
        }
        return true;
    };

    const handleUpload = async (event?: React.ChangeEvent<HTMLInputElement>) => {
        const fileInput = event?.target || fileInputRef.current;
        if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
            toast.error("No file selected", {
                description: "Please select a file to upload",
            });
            return;
        }

        const selectedFile = fileInput.files[0];

        // Validate file before upload
        if (!onValidate(selectedFile)) {
            return;
        }

        // Get authentication parameters
        let authParams;
        try {
            authParams = await authenticator();
        } catch (authError) {
            console.error("Failed to authenticate for upload:", authError);
            toast.error(`${type} upload failed`, {
                description: `Authentication failed. Please try again.`,
            });
            return;
        }

        const { signature, expire, token, publicKey } = authParams;

        // Reset progress and create new abort controller
        setProgress(0);
        abortController.current = new AbortController();

        try {
            const uploadResponse = await upload({
                // Authentication parameters
                publicKey,
                expire,
                token,
                signature,
                file: selectedFile,
                fileName: selectedFile.name,
                folder: folder,
                useUniqueFileName: true,
                // Progress callback
                onProgress: (event) => {
                    const percent = Math.round((event.loaded / event.total) * 100);
                    setProgress(percent);
                },
                // Abort signal
                abortSignal: abortController.current.signal,
            });

            // Success handling
            const uploadedFile = { filePath: uploadResponse.filePath };
            // setFile(uploadedFile);
            // onFileChange(uploadResponse.filePath);
            setProgress(100);

            toast.success(`${type} uploaded successfully`, {
                description: `${uploadResponse.filePath} uploaded successfully!`,
            });

        } catch (error) {
            // Handle specific error types
            if (error instanceof ImageKitAbortError) {
                console.error("Upload aborted:", error.reason);
                toast.error("Upload cancelled", {
                    description: "The upload was cancelled.",
                });
            } else if (error instanceof ImageKitInvalidRequestError) {
                console.error("Invalid request:", error.message);
                toast.error("Invalid request", {
                    description: error.message,
                });
            } else if (error instanceof ImageKitUploadNetworkError) {
                console.error("Network error:", error.message);
                toast.error("Network error", {
                    description: "Please check your internet connection and try again.",
                });
            } else if (error instanceof ImageKitServerError) {
                console.error("Server error:", error.message);
                toast.error("Server error", {
                    description: "There was a problem with the server. Please try again.",
                });
            } else {
                console.error("Upload error:", error);
                toast.error(`${type} upload failed`, {
                    description: `Your ${type} could not be uploaded. Please try again.`,
                });
            }

            // Reset progress on error
            setProgress(0);
        }
    };

    return (
        <ImageKitProvider
            urlEndpoint={urlEndpoint}
        >
            <input
                type="file"
                ref={fileInputRef}
                accept={accept}
                className="hidden"
                onChange={handleUpload}
            />

            <button
                className={cn("upload-btn", styles.button)}
                onClick={(e) => {
                    e.preventDefault();

                    if (fileInputRef.current) {
                        fileInputRef.current.click();
                    }
                }}
                disabled={progress > 0 && progress < 100}
            >
                <Image
                    src="/icons/upload.svg"
                    alt="upload-icon"
                    width={20}
                    height={20}
                    className="object-contain"
                />

                <p className={cn("text-base", styles.placeholder)}>
                    {progress > 0 && progress < 100 ? `Uploading... ${progress}%` : placeholder}
                </p>

                {file && file.filePath && progress === 100 && (
                    <p className={cn("upload-filename", styles.text)}>{file.filePath}</p>
                )}
            </button>

            {progress > 0 && progress < 100 && (
                <div className="w-full rounded-full bg-green-200 mt-2">
                    <div
                        className="progress bg-green-600 h-2 rounded-full transition-all duration-300 flex items-center justify-center text-xs text-white"
                        style={{ width: `${progress}%` }}
                    >
                        {progress}%
                    </div>
                </div>
            )}

            {file && file.filePath &&
                (type === "image" ? (
                    <IKImage
                        urlEndpoint={urlEndpoint}
                        src={file.filePath}
                        width={500}
                        height={300}
                        alt={file.filePath}
                        className="mt-4 rounded-lg"
                    />
                ) : type === "video" ? (
                    <video
                        src={`${urlEndpoint}${file.filePath}`}
                        controls={true}
                        className="h-96 w-full rounded-xl mt-4"
                    />
                ) : null)}
        </ImageKitProvider>
    );
};

export default FileUpload;