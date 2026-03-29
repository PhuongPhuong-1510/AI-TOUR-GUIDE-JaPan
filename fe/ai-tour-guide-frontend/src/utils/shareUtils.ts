// src/utils/shareUtils.ts

export const handleShareContent = async (title: string, text: string, pathOrUrl: string = '') => {
  // 1. XỬ LÝ LINK THÔNG MINH
  // Nếu tham số truyền vào đã có sẵn "http" (full url) thì dùng luôn.
  // Nếu chỉ là path (như "/social?tab=...") thì mới ghép thêm domain gốc.
  const url = pathOrUrl.startsWith('http') 
    ? pathOrUrl 
    : `${window.location.origin}${pathOrUrl}`;

  try {
    // 2. CỐ GẮNG BẬT BẢNG SHARE CỦA HỆ ĐIỀU HÀNH
    if (navigator.share) {
      await navigator.share({
        title: title,
        text: text,
        url: url,
      });
      console.log("Chia sẻ thành công!");
    } else {
      // Nếu trình duyệt (như Chrome trên PC cũ) không có hàm này, ném lỗi để nhảy xuống catch
      throw new Error("Trình duyệt không hỗ trợ Web Share API");
    }
  } catch (error: any) {
    // 3. NẾU NGƯỜI DÙNG CHỈ BẤM NÚT "X" ĐỂ ĐÓNG BẢNG SHARE THÌ BỎ QUA
    if (error.name === 'AbortError') {
      console.log("Người dùng đã hủy chia sẻ.");
      return;
    }

    // 4. FALLBACK: NẾU BẢNG SHARE BỊ LỖI (Do Localhost hoặc Windows) -> TỰ ĐỘNG COPY LINK
    console.log("Share native không khả dụng, tự động copy link...");
    
    try {
      await navigator.clipboard.writeText(url);
      // Hiện thông báo cho người dùng biết là đã copy thành công
      alert(`Đã copy đường dẫn trang cá nhân!\n${url}\n\nBạn có thể dán (Ctrl+V) vào tin nhắn để gửi cho bạn bè.`);
    } catch (clipboardError) {
      console.error("Lỗi copy link:", clipboardError);
      alert("Không thể chia sẻ. Vui lòng copy link trực tiếp trên thanh địa chỉ trình duyệt!");
    }
  }
};