// utils/uploadService.ts
export const uploadToCloudinary = async (file: File): Promise<{ url: string, type: 'image' | 'video' }> => {
  const isVideo = file.type.startsWith('video/');
  const resourceType = isVideo ? 'video' : 'image';

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", "japan_upload");
  formData.append("resource_type", "auto"); // Quan trọng: auto để Cloudinary tự nhận diện

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/donf6ov1y/${resourceType}/upload`,
    { method: "POST", body: formData }
  );
  const data = await response.json();
  
  if (!data.secure_url) throw new Error("Upload failed");

  return { 
    url: data.secure_url, 
    type: resourceType // Trả về 'image' hoặc 'video'
  };
};