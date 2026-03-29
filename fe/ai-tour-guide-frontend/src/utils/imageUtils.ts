/**
 * Hàm nén và resize ảnh trước khi upload
 * @param file - File ảnh gốc
 * @param maxWidth - Chiều rộng tối đa mong muốn (VD: 500px cho avatar)
 * @param quality - Chất lượng nén (0 đến 1, mặc định 0.8)
 */
export const compressImage = (file: File, maxWidth: number = 800, quality: number = 0.8): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      
      img.onload = () => {
        // Tính toán kích thước mới giữ nguyên tỷ lệ
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = (maxWidth * height) / width;
          width = maxWidth;
        }

        // Vẽ ảnh lên canvas
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error("Không thể tạo context canvas"));
          return;
        }
        
        ctx.drawImage(img, 0, 0, width, height);

        // Xuất ra file blob (định dạng JPEG để tối ưu dung lượng)
        canvas.toBlob((blob) => {
          if (blob) {
            // Tạo file mới từ blob với tên cũ
            const newFile = new File([blob], file.name, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            resolve(newFile);
          } else {
            reject(new Error("Lỗi nén ảnh"));
          }
        }, 'image/jpeg', quality);
      };
      
      img.onerror = (error) => reject(error);
    };
    
    reader.onerror = (error) => reject(error);
  });
};