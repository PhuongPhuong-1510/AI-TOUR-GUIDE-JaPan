import "dotenv/config";
import admin from "firebase-admin";
import { faker } from "@faker-js/faker";
import fs from "fs";
import path from "path";
import { fileURLToPath } from 'url';

// --- 1. CẤU HÌNH ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serviceAccountPath = path.join(__dirname, "../config/serviceAccountKey.json");

if (!fs.existsSync(serviceAccountPath)) {
  console.error("❌ LỖI: Thiếu file serviceAccountKey.json");
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    ignoreUndefinedProperties: true 
  });
}

const db = admin.firestore();
const auth = admin.auth();

// --- 2. CẤU HÌNH DỮ LIỆU ---

const DEFAULT_PASSWORD = "password123"; // 🔑 MẬT KHẨU MẶC ĐỊNH

const PERSONAS = [
  {
    type: "foodie",
    bios: ["Đam mê ẩm thực Nhật 🍜", "Cái bụng đói ở Tokyo 😋", "Review đồ ăn chân thực 🍣"],
    postCaptions: ["Bát Ramen ngon nhất từng ăn! 🍜", "Sushi tươi rói, tan trong miệng 🤤", "Street food ở Osaka đỉnh chóp!", "Xếp hàng 1 tiếng mới được ăn món này 😭 nhưng xứng đáng!"],
    diaryTitles: ["Hành trình Food Tour Osaka", "Ăn sập Tokyo 2024", "Review quán Sushi 100 năm tuổi"],
    imageKeywords: ["ramen", "sushi", "takoyaki", "japan food", "izakaya"]
  },
  {
    type: "culture",
    bios: ["Yêu văn hóa & Lịch sử 🇯🇵", "Lang thang Kyoto ⛩️", "Sống chậm lại 🍵"],
    postCaptions: ["Bình yên quá... ⛩️", "Ngôi đền này linh thiêng lắm mọi người ơi", "May mắn gặp được Geisha 👘", "Hoàng hôn ở đây đẹp đến nao lòng"],
    diaryTitles: ["Một ngày mặc Kimono ở Kyoto", "Lạc lối ở Fushimi Inari", "Trải nghiệm trà đạo đúng chuẩn"],
    imageKeywords: ["kyoto temple", "kimono", "mt fuji", "cherry blossom", "japan shrine"]
  },
  {
    type: "modern",
    bios: ["Tokyo Life 🌃", "IT Engineer in Japan 💻", "Thích chụp ảnh phố phường 📸"],
    postCaptions: ["Tokyo về đêm đẹp xỉu 🌃", "Shibuya đông nghẹt người", "Cuối tuần chill tại cafe view tháp Tokyo ☕", "Tàu điện giờ cao điểm sợ thật 😱"],
    diaryTitles: ["Cuộc sống Tokyo về đêm", "Mua sắm ở Akihabara", "Check-in Shibuya Sky"],
    imageKeywords: ["tokyo night", "shibuya crossing", "akihabara", "japan city", "neon lights"]
  }
];

// --- 3. LOGIC TẠO ---

const generateUsers = async () => {
  console.log(`🚀 Đang tạo 10 User...`);
  const users = [];

  for (let i = 0; i < 10; i++) {
    const persona = PERSONAS[Math.floor(Math.random() * PERSONAS.length)];
    const sex = Math.random() > 0.5 ? 'female' : 'male';
    const firstName = faker.person.firstName(sex);
    const lastName = faker.person.lastName(sex);
    const fullName = `${lastName} ${firstName}`;
    const email = faker.internet.email({ firstName, lastName }).toLowerCase();
    const photoURL = `https://randomuser.me/api/portraits/${sex === 'female' ? 'women' : 'men'}/${i + 10}.jpg`;

    try {
      // 1. Tạo Auth User (Login được)
      let userId;
      try {
        const userRecord = await auth.createUser({
          email: email,
          password: DEFAULT_PASSWORD,
          displayName: fullName,
          photoURL: photoURL,
          emailVerified: true
        });
        userId = userRecord.uid;
      } catch (e) {
        continue; // Bỏ qua nếu email trùng
      }

      // 2. Tạo Firestore User (Profile hiển thị)
      const userDbData = {
        fullName,
        username: email.split('@')[0],
        email,
        bio: persona.bios[Math.floor(Math.random() * persona.bios.length)],
        city: ["Tokyo, Nhật Bản", "Osaka, Nhật Bản", "Kyoto, Nhật Bản"][Math.floor(Math.random() * 3)],
        photoURL,
        coverPhotoURL: `https://loremflickr.com/1200/400/${persona.imageKeywords[0].split(' ')[0]}`,
        stats: {
          posts: faker.number.int({ min: 5, max: 30 }),
          followers: faker.number.int({ min: 50, max: 1000 }),
          following: faker.number.int({ min: 20, max: 200 }),
        },
        persona: persona, 
        createdAt: admin.firestore.Timestamp.now(),
      };

      const { persona: p, ...dataToSave } = userDbData;
      await db.collection("users").doc(userId).set(dataToSave);
      
      users.push({ id: userId, ...userDbData });
      
      // 🔥 IN RA EMAIL VÀ PASS ĐỂ BẠN COPY
      console.log(`   👤 [${persona.type.toUpperCase()}] ${email}  |  Pass: ${DEFAULT_PASSWORD}`);

    } catch (err) {
      console.error(err);
    }
  }
  return users;
};

const generateContent = async (users) => {
  console.log(`\n📸 Đang tạo Posts, Diaries, Highlights...`);

  for (const user of users) {
    const persona = user.persona;

    // --- POSTS ---
    for (let k = 0; k < 3; k++) {
      const isVideo = Math.random() > 0.9;
      const likedBy = users.filter(u => u.id !== user.id).sort(() => 0.5 - Math.random()).slice(0, faker.number.int({ min: 1, max: 5 })).map(u => u.id);
      
      const postRef = await db.collection("posts").add({
        userId: user.id,
        userName: user.fullName,
        userAvatar: user.photoURL,
        src: isVideo ? "https://cdn.coverr.co/videos/coverr-walking-in-tokyo-at-night-4677/1080p.mp4" : faker.image.urlLoremFlickr({ category: persona.imageKeywords[0].split(' ')[0] }),
        type: isVideo ? "video" : "image",
        content: persona.postCaptions[Math.floor(Math.random() * persona.postCaptions.length)],
        likes: likedBy.length,
        likedBy: likedBy,
        commentsCount: 0,
        createdAt: admin.firestore.Timestamp.fromDate(faker.date.recent({ days: 7 })),
      });

      if (Math.random() > 0.5) {
        const commenter = users[Math.floor(Math.random() * users.length)];
        const comments = ["Đẹp quá 😍", "Xin info!", "Tuyệt vời 🔥", "Nhìn mê quá", "10 điểm"];
        await postRef.collection("comments").add({
          userId: commenter.id,
          userName: commenter.fullName,
          userAvatar: commenter.photoURL,
          content: comments[Math.floor(Math.random() * comments.length)],
          createdAt: admin.firestore.Timestamp.now()
        });
        await postRef.update({ commentsCount: 1 });
      }
    }

    // --- DIARIES ---
    const diaryTitle = persona.diaryTitles[Math.floor(Math.random() * persona.diaryTitles.length)];
    const cover = faker.image.urlLoremFlickr({ category: persona.imageKeywords[0].split(' ')[0], width: 800, height: 400 });
    await db.collection("diaries").add({
      userId: user.id,
      title: diaryTitle,
      caption: `Chuyến đi ${diaryTitle} thật đáng nhớ!`,
      media: [{ url: cover, type: 'image' }],
      coverUrl: cover,
      location: user.city,
      travelDate: faker.date.past().toISOString(),
      likes: 5,
      likedBy: [],
      commentsCount: 0,
      createdAt: admin.firestore.Timestamp.now()
    });

    // --- HIGHLIGHTS ---
    await db.collection("highlights").add({
      userId: user.id,
      title: "Trip 2024 ✈️",
      cover: faker.image.urlLoremFlickr({ category: 'japan', width: 300, height: 300 }),
      items: [{ id: faker.string.uuid(), src: cover, type: 'image', createdAt: new Date().toISOString() }],
      createdAt: admin.firestore.Timestamp.now()
    });
  }
};

const run = async () => {
  const users = await generateUsers();
  await generateContent(users);
  console.log("\n🎉 XONG! Hãy copy email ở trên để đăng nhập.");
};

run();