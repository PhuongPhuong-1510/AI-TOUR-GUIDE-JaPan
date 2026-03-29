// App.tsx
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from "react-router-dom";

// 1. Import AuthProvider và hook useAuth từ file Context bạn vừa tạo
import { AuthProvider, useAuth } from "./context/AuthContext";
import PublicProfile from './components/Friends/PublicProfile'; // Import trang vừa tạo
import { useNavigate, useLocation } from 'react-router-dom'; // <--- 1. Import useLocation
// 2. Import các trang của bạn (Giữ nguyên như cũ)
import Home from "./pages/Home";
import Map from "./pages/MapNavigation";
import NewsFeed from "./pages/NewsFeed/NewsFeed";
import NewsDetail from "./pages/NewsFeed/NewsDetail";
import LoginApp from "./pages/Login";
import RegisterApp from "./pages/Register";
import AppNavigation from "./pages/SocialMenu"; // File chứa Menu Tiện ích
import ProfilePage from "./pages/Profile";     // File Profile xịn
import MapExplorePage from "./pages/MapExplorePage";
import ARViewPage from "./pages/ARViewPage";
import VtuberTestPage from './pages/VtuberTestPage';

const ProtectedRoute = () => {
  const { currentUser } = useAuth(); // Lấy user từ Firebase Auth
  return currentUser ? <Outlet /> : <Navigate to="/login" replace />;
};

// --- Component Route Công khai (Public) ---
// Chỉ cho phép vào khi CHƯA đăng nhập (Ví dụ: Đã login rồi thì không được vào trang Login nữa)
const PublicRoute = () => {
  const { currentUser } = useAuth();
  return currentUser ? <Navigate to="/" replace /> : <Outlet />;
};

function App() {
  return (
    // 3. Bọc toàn bộ ứng dụng trong AuthProvider để cung cấp dữ liệu user
    <AuthProvider>
      <Router>
        <Routes>
          {/* --- NHÓM 1: Các trang dành cho khách (Chưa đăng nhập) --- */}
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<LoginApp />} />
            <Route path="/register" element={<RegisterApp />} />
          </Route>

          {/* --- NHÓM 2: Các trang cần bảo mật (Đã đăng nhập) --- */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Home />} />
            <Route path="/map" element={<Map />} />
            <Route path="/new" element={<NewsFeed />} />
            <Route path="/news/:id" element={<NewsDetail />} />
            <Route path="/social" element={<AppNavigation />} />
            <Route path="/explore" element={<MapExplorePage />} />
            <Route path="/ar-view" element={<ARViewPage />} />
            <Route path="/vtuber-test" element={<VtuberTestPage />} />

        
        {/* Trang Cá nhân riêng biệt */}
        <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Route mặc định: Nếu nhập linh tinh thì về Home (hoặc trang 404 tùy bạn) */}
          <Route path="*" element={<Navigate to="/" replace />} />
          <Route path="/user/:userId" element={<PublicProfile />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;