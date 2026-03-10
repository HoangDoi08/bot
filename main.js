// ============================================================
//  🎓 Discord Bot - Đếm ngược THPT 2026 (TỰ ĐỘNG)
//  - Tự cập nhật embed mỗi phút trong kênh chỉ định
//  - Không cần lệnh, không cần node-cron
//  Cài đặt: npm install discord.js
//  Chạy:    node thpt2026_bot.js
// ============================================================

const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");
const { token } = require("./config.json"); // Hoặc thay bằng string token trực tiếp
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// ============================================================
//  ⚙️ CẤU HÌNH — CHỈ CẦN SỬA PHẦN NÀY
// ============================================================
const BOT_TOKEN         = "MTQ4MDEzODU0NTI3MTE0NDUwOA.GdnctM.W9wwstWIR2PgOVSHNped1j5GEV7i2xFLjj2B-0";  // 👈 Token bot
const COUNTDOWN_CHANNEL = "1480485857029783592"; // 👈 ID kênh để đăng đếm ngược
const UPDATE_INTERVAL   = 5 * 1000;              // Cập nhật mỗi 60 giây
// ============================================================

// Ngày thi THPT 2026
const EXAM_DATE = new Date("2026-06-11T07:30:00+07:00");

// ID của tin nhắn đếm ngược (để edit thay vì spam)
let countdownMessageId = null;

// ========================
//  TÍNH ĐẾM NGƯỢC
// ========================
function getCountdown() {
  const now  = new Date();
  const diff = EXAM_DATE - now;

  if (diff <= 0) return null;

  return {
    total:   diff,
    days:    Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours:   Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((diff % (1000 * 60)) / 1000),
  };
}

function progressBar(days) {
  const total   = 270;
  const elapsed = Math.max(0, Math.min(total, total - days));
  const pct     = Math.floor((elapsed / total) * 100);
  const filled  = Math.floor(pct / 5);
  const empty   = 20 - filled;
  return `\`[${"█".repeat(filled)}${"░".repeat(empty)}]\` **${pct}%**`;
}

function getMood(days) {
  if (days === 0)  return { color: 0xf1c40f, emoji: "🔥🔥🔥", msg: "**HÔM NAY LÀ NGÀY THI!** Bình tĩnh, tự tin và làm hết sức! 💪" };
  if (days <= 1)   return { color: 0xe74c3c, emoji: "😰",      msg: "Còn **1 ngày**! Ngủ sớm, ăn no, nghỉ ngơi — đừng ôn thêm nữa!" };
  if (days <= 3)   return { color: 0xe67e22, emoji: "😱",      msg: "Gần rồi! Ôn lại kiến thức trọng tâm, giữ tinh thần thật vững!" };
  if (days <= 7)   return { color: 0xf39c12, emoji: "⚡",      msg: "Còn **1 tuần**! Bước vào giai đoạn **nước rút** thôi nào!" };
  if (days <= 14)  return { color: 0xe67e22, emoji: "💪",      msg: "Còn **2 tuần**! Tập trung cao độ, không buông lơi nhé!" };
  if (days <= 30)  return { color: 0x3498db, emoji: "📚",      msg: "Còn **1 tháng**! Ôn đều các môn, đừng bỏ sót kiến thức!" };
  if (days <= 60)  return { color: 0x9b59b6, emoji: "🎯",      msg: "Còn **2 tháng**! Lên kế hoạch ôn tập cụ thể từng ngày đi!" };
  if (days <= 100) return { color: 0x2ecc71, emoji: "🌱",      msg: "Hành trình còn dài, nhưng **mỗi ngày học là mỗi ngày tiến!**" };
  return                   { color: 0x2c3e50, emoji: "✨",      msg: "Cố gắng mỗi ngày, thành quả sẽ xứng đáng với nỗ lực của bạn!" };
}

// Mẹo học tập xoay vòng theo ngày
function getDailyTip(days) {
  const tips = [
    "Ôn theo chủ đề, không học tủ. Làm đề thi thử nhiều năm trước để quen dạng bài.",
    "Dùng kỹ thuật Pomodoro: học 25 phút, nghỉ 5 phút — tập trung hơn, nhớ lâu hơn.",
    "Ngủ đủ 7-8 tiếng mỗi đêm. Não cần ngủ để ghi nhớ kiến thức vừa học.",
    "Uống đủ nước khi học bài. Mất nước khiến não hoạt động kém hiệu quả hơn 20%.",
    "Ôn lại bài cũ sau 1 ngày, 3 ngày, 1 tuần để nhớ lâu theo đường cong Ebbinghaus.",
    "Tắt điện thoại hoặc dùng chế độ tập trung khi học để không bị phân tâm.",
    "Giải thích lại kiến thức vừa học bằng lời của chính mình — cách học hiệu quả nhất!",
    "Làm đề trong điều kiện thi thật: đủ thời gian, không xem tài liệu.",
    "Chia nhỏ mục tiêu: hôm nay học 10 từ vựng, làm 5 bài tập — dễ thực hiện hơn.",
    "Vận động nhẹ 15 phút sau mỗi 2 tiếng học giúp não được nghỉ và tái nạp năng lượng.",
    "Đọc kỹ đề trước khi làm bài, gạch chân từ quan trọng để không bỏ sót yêu cầu.",
    "Đừng để trống câu nào trong bài thi trắc nghiệm — luôn có 25% cơ hội đúng!",
  ];
  return tips[days % tips.length];
}

// ========================
//  TẠO EMBED
// ========================
function buildEmbed() {
  const cd = getCountdown();

  if (!cd) {
    return new EmbedBuilder()
      .setColor(0xf1c40f)
      .setTitle("🎓 Kỳ thi THPT Quốc Gia 2026 đã diễn ra!")
      .setDescription("Chúc tất cả các sĩ tử thi thật tốt! 🌸\nKết quả sẽ sớm được công bố!")
      .setTimestamp();
  }

  const mood = getMood(cd.days);

  return new EmbedBuilder()
    .setColor(mood.color)
    .setTitle("🎓  ĐẾM NGƯỢC  ·  THI TỐT NGHIỆP THPT 2026")
    .setDescription(`${mood.emoji}  ${mood.msg}\n\u200b`)
    .addFields(
      {
        name: "⏳  Thời gian còn lại",
        value: `> ## ${cd.days} ngày  •  ${String(cd.hours).padStart(2,"0")} giờ  •  ${String(cd.minutes).padStart(2,"0")} phút  •  ${String(cd.seconds).padStart(2,"0")} giây`,
        inline: false,
      },
      {
        name: "📊  Tiến độ năm học",
        value: progressBar(cd.days),
        inline: false,
      },
      {
        name: "📅  Ngày thi",
        value: "**Thứ Năm 11/06** & **Thứ Sáu 12/06/2026**",
        inline: true,
      },
      {
        name: "📝  Môn bắt buộc",
        value: "Ngữ Văn · Toán",
        inline: true,
      },
      {
        name: "🎯  Môn lựa chọn",
        value: "Chọn 2 trong các môn KHTN / KHXH / Ngoại ngữ",
        inline: true,
      },
      {
        name: "\u200b",
        value: "💡 **Mẹo hôm nay:** " + getDailyTip(cd.days),
        inline: false,
      }
    )
    .setFooter({
      text: `🕐 Cập nhật lúc ${new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}  •  Kỳ thi THPT Quốc Gia 2026`,
    });
}

// ========================
//  CẬP NHẬT TIN NHẮN
// ========================
async function updateCountdown() {
  try {
    const channel = await client.channels.fetch(COUNTDOWN_CHANNEL);
    if (!channel) {
      console.error("❌ Không tìm thấy kênh! Kiểm tra lại COUNTDOWN_CHANNEL.");
      return;
    }

    const embed = buildEmbed();

    // Nếu đã có tin nhắn → edit (không spam kênh)
    if (countdownMessageId) {
      try {
        const msg = await channel.messages.fetch(countdownMessageId);
        await msg.edit({ embeds: [embed] });
        console.log(`✅ Đã cập nhật lúc ${new Date().toLocaleTimeString("vi-VN")}`);
        return;
      } catch {
        // Tin nhắn bị xoá → gửi lại
        countdownMessageId = null;
      }
    }

    // Gửi tin nhắn mới
    const sent = await channel.send({ embeds: [embed] });
    countdownMessageId = sent.id;
    console.log(`📩 Đã gửi tin nhắn đếm ngược (ID: ${sent.id})`);

  } catch (err) {
    console.error("❌ Lỗi cập nhật:", err.message);
  }
}

// ========================
//  STATUS BOT
// ========================
function updateStatus() {
  const cd = getCountdown();
  if (!cd) {
    client.user.setActivity("🎓 THPT 2026 đã diễn ra!", { type: 3 });
  } else {
    client.user.setActivity(
      `⏳ Còn ${cd.days} ngày ${String(cd.hours).padStart(2,"0")}h${String(cd.minutes).padStart(2,"0")}p thi THPT`,
      { type: 3 }
    );
  }
}

// ========================
//  KHỞI ĐỘNG
// ========================
client.once("ready", async () => {
  console.log("=".repeat(50));
  console.log(`✅ Bot đăng nhập: ${client.user.tag}`);
  console.log(`📅 Ngày thi THPT 2026: 11-12/06/2026`);
  console.log(`📢 Kênh đếm ngược ID: ${COUNTDOWN_CHANNEL}`);
  console.log(`🔄 Cập nhật mỗi: ${UPDATE_INTERVAL / 1000} giây`);

  const cd = getCountdown();
  if (cd) {
    console.log(`⏳ Còn: ${cd.days} ngày ${cd.hours} giờ ${cd.minutes} phút ${cd.seconds} giây`);
  } else {
    console.log("📌 Kỳ thi đã diễn ra!");
  }
  console.log("=".repeat(50));

  // Gửi ngay lập tức khi khởi động
  await updateCountdown();
  updateStatus();

  // Tự động cập nhật mỗi phút bằng setInterval (không cần thư viện ngoài)
  setInterval(async () => {
    await updateCountdown();
    updateStatus();
  }, UPDATE_INTERVAL);
});

client.login(BOT_TOKEN);