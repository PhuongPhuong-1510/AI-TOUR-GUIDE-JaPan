import React, { useState, useEffect } from 'react';
import { Search, X, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '../../firebase';

const UserSearch = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Hàm tìm kiếm (Debounce đơn giản bằng useEffect)
  useEffect(() => {
    const searchUsers = async () => {
      if (searchTerm.trim().length === 0) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const usersRef = collection(db, 'users');
        // Kỹ thuật tìm kiếm "Start With" trong Firestore
        // Tìm tên bắt đầu bằng từ khóa (VD: "Nam" -> tìm ra "Nam Anh", "Nam Cao")
        const q = query(
          usersRef,
          where('fullName', '>=', searchTerm),
          where('fullName', '<=', searchTerm + '\uf8ff'),
          limit(5)
        );

        const querySnapshot = await getDocs(q);
        const users: any[] = [];
        querySnapshot.forEach((doc) => {
          users.push({ id: doc.id, ...doc.data() });
        });
        setResults(users);
      } catch (error) {
        console.error("Lỗi tìm kiếm:", error);
      } finally {
        setLoading(false);
      }
    };

    // Delay 500ms để không gọi API liên tục khi gõ
    const delayDebounce = setTimeout(() => {
      searchUsers();
    }, 500);

    return () => clearTimeout(delayDebounce);
  }, [searchTerm]);

  const handleSelectUser = (userId: string) => {
    setSearchTerm(''); // Xóa ô tìm kiếm
    setResults([]); // Ẩn kết quả
    navigate(`/user/${userId}`); // Chuyển hướng sang trang Public Profile
  };

  return (
    <div className="relative w-full max-w-md z-50">
      {/* Ô Input */}
      <div className="flex items-center bg-white/50 px-4 py-2.5 rounded-full border border-white/60 focus-within:border-[#FF9EAA] focus-within:bg-white focus-within:shadow-md transition-all">
        <Search size={18} className="text-gray-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Tìm kiếm người dùng..."
          className="bg-transparent border-none outline-none text-gray-700 placeholder-gray-400 w-full ml-2 text-sm font-medium"
        />
        {searchTerm && (
          <button onClick={() => setSearchTerm('')}>
            <X size={16} className="text-gray-400 hover:text-gray-600" />
          </button>
        )}
      </div>

      {/* Danh sách kết quả (Dropdown) */}
      {(results.length > 0 || loading) && (
        <div className="absolute top-12 left-0 w-full bg-white/90 backdrop-blur-xl border border-white rounded-2xl shadow-xl overflow-hidden">
          {loading ? (
             <div className="p-4 text-center text-xs text-gray-500">Đang tìm...</div>
          ) : (
            <ul>
              {results.map((user) => (
                <li key={user.id}>
                  <button
                    onClick={() => handleSelectUser(user.id)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-pink-50 transition-colors text-left"
                  >
                    <img 
                      src={user.photoURL || "https://i.pravatar.cc/150"} 
                      alt={user.fullName} 
                      className="w-10 h-10 rounded-full object-cover border border-white shadow-sm"
                    />
                    <div>
                      <p className="text-sm font-bold text-gray-800">{user.fullName}</p>
                      <p className="text-xs text-gray-500">@{user.username || 'unknown'}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default UserSearch;