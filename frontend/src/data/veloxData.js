// Dữ liệu gốc được tách từ d:\VELOX_STUDIO_Unslop.html

const BASE =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/";
const SHEET_A =
  BASE + "hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png";
const SHEET_B =
  BASE + "hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png";
const SINGLE_VOLT =
  BASE + "hf_20261206_064931_d6df0d15-119a-4b3c-92ab-fa3f5edaa476.png";

export const LS_KEY = "velox_studio_v2";

export const SHOP_CONFIG = {
  name: "VÉLOX STUDIO",
  currency: "₫",
  freeShipThreshold: 3000000,
  defaultSize: "41",
  shoes: [
    {
      num: "01",
      colour: "Băng Giá",
      model: "Polar Glide",
      isNew: false,
      purpose: "long",
      purposeLbl: "Đường dài",
      weight: "218g",
      weightNum: 218,
      stock: "Còn hàng · Giao 2H",
      lowStock: false,
      price: 3190000,
      origPrice: 3590000,
      salePct: 0,
      stats: [92, 94, 88, 93],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.3516, 0.0582, 0.6364, 0.4401],
      url: SHEET_A,
      desc: "Tối ưu cho các buổi chạy dài cuối tuần với đệm bọt nitơ êm ái và gam xám băng trung tính.",
      palette: {
        stageBg: "#ECEFF4",
        stageWell: "#E0E6EE",
        spot: "#8EA2BE",
        stageInk: "#171E2E",
        stageSub: "#4B5568",
        stageMuted: "#5A6578",
        stageLine: "rgba(23,30,46,0.10)",
        btnBg: "#171E2E",
        btnInk: "#F5F7FA",
        shadow: "rgba(23,30,46,0.16)",
        accent: "#4A6FA5",
        accentInk: "#315282",
        darkAccent: "#98B7E4",
        swatch: "#8EA2BE",
      },
    },
    {
      num: "02",
      colour: "Sóng Biển",
      model: "Wave Shift",
      isNew: true,
      purpose: "speed",
      purposeLbl: "Tốc độ",
      weight: "212g",
      weightNum: 212,
      stock: "Còn hàng · Giao 2H",
      lowStock: false,
      price: 2890000,
      origPrice: 3690000,
      salePct: 22,
      soldPct: 78,
      stats: [93, 95, 91, 96],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.6815, 0.5214, 0.9823, 0.9264],
      url: SHEET_B,
      desc: "Phối màu tốc độ nhẹ 212g, thân lưới AeroKnit 3D thoáng khí tối đa cho bài chạy tempo.",
      palette: {
        stageBg: "#EAF2F6",
        stageWell: "#DCE9F0",
        spot: "#63A8CC",
        stageInk: "#10283A",
        stageSub: "#425E70",
        stageMuted: "#526C7D",
        stageLine: "rgba(16,40,58,0.10)",
        btnBg: "#10283A",
        btnInk: "#F2F8FB",
        shadow: "rgba(16,40,58,0.16)",
        accent: "#207A96",
        accentInk: "#166179",
        darkAccent: "#6EC8E8",
        swatch: "#63A8CC",
      },
    },
    {
      num: "03",
      colour: "Rêu Phong",
      model: "Moss Trail",
      isNew: false,
      purpose: "long",
      purposeLbl: "Đường dài",
      weight: "224g",
      weightNum: 224,
      stock: "Còn hàng · Giao 2H",
      lowStock: false,
      price: 3290000,
      origPrice: 3590000,
      salePct: 0,
      stats: [91, 90, 96, 89],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.3482, 0.0539, 0.6501, 0.4572],
      url: SHEET_B,
      desc: "Tăng cường rãnh bám GripLock Carbon đa hướng cho mặt đường ẩm và cung đường hỗn hợp.",
      palette: {
        stageBg: "#F1EFE5",
        stageWell: "#E6E2D3",
        spot: "#ABA066",
        stageInk: "#242312",
        stageSub: "#55533A",
        stageMuted: "#706D54",
        stageLine: "rgba(36,35,18,0.10)",
        btnBg: "#242312",
        btnInk: "#F7F5EE",
        shadow: "rgba(36,35,18,0.16)",
        accent: "#6B732D",
        accentInk: "#52591F",
        darkAccent: "#C5CC7B",
        swatch: "#ABA066",
      },
    },
    {
      num: "04",
      colour: "Điện Quang",
      model: "Volt Surge",
      isNew: false,
      purpose: "speed",
      purposeLbl: "Tốc độ",
      weight: "208g",
      weightNum: 208,
      stock: "Sắp hết size 41–42",
      lowStock: true,
      price: 2890000,
      origPrice: 3890000,
      salePct: 26,
      soldPct: 88,
      stats: [96, 97, 94, 95],
      type: "single",
      w: 2048,
      h: 1360,
      bbox: [0.166, 0.0824, 0.832, 0.9294],
      url: SINGLE_VOLT,
      desc: "Phiên bản nhẹ nhất dòng VÉLOX (208g) thiết kế riêng cho cự ly tốc độ và thi đấu marathon.",
      palette: {
        stageBg: "#1B1D1A",
        stageWell: "#252823",
        spot: "#B8DE42",
        stageInk: "#F2F2EC",
        stageSub: "#B6B9B0",
        stageMuted: "#8E9187",
        stageLine: "rgba(242,242,236,0.12)",
        btnBg: "#F2F2EC",
        btnInk: "#161615",
        shadow: "rgba(0,0,0,0.42)",
        accent: "#B8DE42",
        accentInk: "#465C00",
        darkAccent: "#C8ED4C",
        swatch: "#B8DE42",
      },
    },
    {
      num: "05",
      colour: "Cát Sa Mạc",
      model: "Dune Pacer",
      isNew: false,
      purpose: "long",
      purposeLbl: "Đường dài",
      weight: "220g",
      weightNum: 220,
      stock: "Còn hàng · Giao 2H",
      lowStock: false,
      price: 3190000,
      origPrice: 3590000,
      salePct: 0,
      stats: [92, 91, 93, 90],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.016, 0.0557, 0.3168, 0.4572],
      url: SHEET_B,
      desc: "Sắc cát ấm dễ phối đồ hằng ngày kết hợp lớp đệm bền bỉ giữ dáng sau nhiều trăm km.",
      palette: {
        stageBg: "#F3EDE6",
        stageWell: "#E7DDD2",
        spot: "#C5976E",
        stageInk: "#2A1E15",
        stageSub: "#5D4A3B",
        stageMuted: "#7A6656",
        stageLine: "rgba(42,30,21,0.10)",
        btnBg: "#2A1E15",
        btnInk: "#F8F4EF",
        shadow: "rgba(58,36,20,0.16)",
        accent: "#8F5D34",
        accentInk: "#704623",
        darkAccent: "#DFB48E",
        swatch: "#C5976E",
      },
    },
    {
      num: "06",
      colour: "Lửa Hồng",
      model: "Aero Drift",
      isNew: false,
      purpose: "speed",
      purposeLbl: "Tốc độ",
      weight: "215g",
      weightNum: 215,
      stock: "Sắp hết size 42",
      lowStock: true,
      price: 2990000,
      origPrice: 3790000,
      salePct: 21,
      soldPct: 84,
      stats: [95, 96, 92, 95],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.0297, 0.0591, 0.3162, 0.4392],
      url: SHEET_A,
      desc: "Giày chạy bộ đệm bọt nitơ siêu nhẹ 215g với thân lưới AeroKnit 3D thoáng khí và đế GripLock.",
      palette: {
        stageBg: "#F4EAE5",
        stageWell: "#EBE0D9",
        spot: "#DF7D57",
        stageInk: "#1E1815",
        stageSub: "#574841",
        stageMuted: "#73645D",
        stageLine: "rgba(30,24,21,0.10)",
        btnBg: "#161615",
        btnInk: "#F5F5F2",
        shadow: "rgba(68,34,20,0.18)",
        accent: "#C2461A",
        accentInk: "#A33610",
        darkAccent: "#F09068",
        swatch: "#DF7D57",
      },
    },
    {
      num: "07",
      colour: "San Hô",
      model: "Reef Dash",
      isNew: true,
      purpose: "speed",
      purposeLbl: "Tốc độ",
      weight: "214g",
      weightNum: 214,
      stock: "Còn hàng · Giao 2H",
      lowStock: false,
      price: 3290000,
      origPrice: 3690000,
      salePct: 0,
      stats: [94, 95, 90, 94],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.0291, 0.5248, 0.3162, 0.9084],
      url: SHEET_A,
      desc: "Trọng tâm thấp cùng mũi giày cong nhẹ hỗ trợ chuyển bước nhanh khi bứt tốc trên đường nhựa.",
      palette: {
        stageBg: "#F5EAE8",
        stageWell: "#EBDAD6",
        spot: "#E26E60",
        stageInk: "#2B1715",
        stageSub: "#64423E",
        stageMuted: "#81605C",
        stageLine: "rgba(43,23,21,0.10)",
        btnBg: "#2B1715",
        btnInk: "#FAF3F2",
        shadow: "rgba(76,24,18,0.16)",
        accent: "#B84237",
        accentInk: "#942E25",
        darkAccent: "#F29285",
        swatch: "#E26E60",
      },
    },
    {
      num: "08",
      colour: "Hoa Hồng",
      model: "Bloom Rise",
      isNew: true,
      purpose: "long",
      purposeLbl: "Đường dài",
      weight: "216g",
      weightNum: 216,
      stock: "Còn hàng · Giao 2H",
      lowStock: false,
      price: 3190000,
      origPrice: 3590000,
      salePct: 0,
      stats: [93, 94, 89, 95],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.3482, 0.5214, 0.6501, 0.9255],
      url: SHEET_B,
      desc: "Vải lưới đan thoáng khí 95% kết hợp cổ chân lót mềm cho cảm giác dễ chịu trên đường chạy dài.",
      palette: {
        stageBg: "#F4ECEF",
        stageWell: "#EADFDF",
        spot: "#DF94AA",
        stageInk: "#2A1820",
        stageSub: "#624651",
        stageMuted: "#7E636E",
        stageLine: "rgba(42,24,32,0.10)",
        btnBg: "#2A1820",
        btnInk: "#FAF4F6",
        shadow: "rgba(72,26,42,0.15)",
        accent: "#A64B68",
        accentInk: "#8A3651",
        darkAccent: "#EBACC0",
        swatch: "#DF94AA",
      },
    },
    {
      num: "09",
      colour: "Đỏ Rượu",
      model: "Ruby Pulse",
      isNew: false,
      purpose: "long",
      purposeLbl: "Đường dài",
      weight: "222g",
      weightNum: 222,
      stock: "Còn hàng · Giao 2H",
      lowStock: false,
      price: 3290000,
      origPrice: 3690000,
      salePct: 0,
      stats: [92, 93, 91, 92],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.6809, 0.0539, 0.9823, 0.4572],
      url: SHEET_B,
      desc: "Tông đỏ rượu trầm cùng phần gót ổn định giúp giữ trục bàn chân vững vàng suốt cự ly 21K.",
      palette: {
        stageBg: "#F2EAEC",
        stageWell: "#E6DADE",
        spot: "#AE5467",
        stageInk: "#281319",
        stageSub: "#5B3B44",
        stageMuted: "#785A63",
        stageLine: "rgba(40,19,25,0.10)",
        btnBg: "#281319",
        btnInk: "#F9F3F4",
        shadow: "rgba(60,18,28,0.16)",
        accent: "#822F42",
        accentInk: "#692132",
        darkAccent: "#E392A4",
        swatch: "#AE5467",
      },
    },
    {
      num: "10",
      colour: "Oải Hương",
      model: "Lilac Float",
      isNew: false,
      purpose: "long",
      purposeLbl: "Đường dài",
      weight: "215g",
      weightNum: 215,
      stock: "Còn hàng · Giao 2H",
      lowStock: false,
      price: 3190000,
      origPrice: 3590000,
      salePct: 0,
      stats: [95, 95, 88, 94],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.6747, 0.0591, 0.9623, 0.4401],
      url: SHEET_A,
      desc: "Cân bằng giữa độ êm cao 95% và trọng lượng nhẹ 215g cho cả chạy phục hồi lẫn đi lại hằng ngày.",
      palette: {
        stageBg: "#EFEDF5",
        stageWell: "#E3DFEE",
        spot: "#9B89D0",
        stageInk: "#1E1930",
        stageSub: "#504868",
        stageMuted: "#6D6684",
        stageLine: "rgba(30,25,48,0.10)",
        btnBg: "#1E1930",
        btnInk: "#F6F5FA",
        shadow: "rgba(36,26,64,0.16)",
        accent: "#6652A8",
        accentInk: "#4F3C8C",
        darkAccent: "#C2B3F0",
        swatch: "#9B89D0",
      },
    },
    {
      num: "11",
      colour: "Xanh Đêm",
      model: "Dusk Racer",
      isNew: false,
      purpose: "speed",
      purposeLbl: "Tốc độ",
      weight: "210g",
      weightNum: 210,
      stock: "Sắp hết size 40–41",
      lowStock: true,
      price: 2990000,
      origPrice: 3790000,
      salePct: 21,
      soldPct: 74,
      stats: [94, 96, 95, 93],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.3527, 0.524, 0.6364, 0.9092],
      url: SHEET_A,
      desc: "Thiết kế chuyên biệt cho các buổi chạy tối và thi đấu tốc độ với độ bám carbon vượt trội.",
      palette: {
        stageBg: "#182038",
        stageWell: "#212B4A",
        spot: "#E0B83E",
        stageInk: "#F2F1EC",
        stageSub: "#B6BCD0",
        stageMuted: "#8D96B2",
        stageLine: "rgba(242,241,236,0.12)",
        btnBg: "#F2F1EC",
        btnInk: "#182038",
        shadow: "rgba(4,8,22,0.45)",
        accent: "#E0B83E",
        accentInk: "#7A5A00",
        darkAccent: "#EBC85A",
        swatch: "#3B508C",
      },
    },
    {
      num: "12",
      colour: "Đơn Sắc",
      model: "Mono Flux",
      isNew: true,
      purpose: "long",
      purposeLbl: "Đường dài",
      weight: "217g",
      weightNum: 217,
      stock: "Còn hàng · Giao 2H",
      lowStock: false,
      price: 3290000,
      origPrice: 3690000,
      salePct: 0,
      stats: [92, 94, 92, 94],
      type: "sheet",
      w: 3504,
      h: 2336,
      bbox: [0.016, 0.5231, 0.3168, 0.9264],
      url: SHEET_B,
      desc: "Phối màu đơn sắc tối giản phù hợp cả đường chạy lẫn trang phục thường nhật.",
      palette: {
        stageBg: "#EFEFEE",
        stageWell: "#E4E4E2",
        spot: "#8F8F8B",
        stageInk: "#161615",
        stageSub: "#4E4E4A",
        stageMuted: "#6A6A64",
        stageLine: "rgba(22,22,21,0.10)",
        btnBg: "#161615",
        btnInk: "#F5F5F2",
        shadow: "rgba(0,0,0,0.15)",
        accent: "#3F3F3B",
        accentInk: "#2A2A27",
        darkAccent: "#D4D4CE",
        swatch: "#8F8F8B",
      },
    },
  ],
};

// Tính sẵn tỉ lệ bounding box để cắt đúng từng đôi giày trong sprite sheet
export const SHOES = SHOP_CONFIG.shoes.map((s) => {
  const [x0, y0, x1, y1] = s.bbox;
  const bw = x1 - x0;
  const bh = y1 - y0;
  const ar = (bw * s.w) / (bh * s.h);
  return { ...s, bw, bh, ar };
});

export const BOX_AR = Math.max(...SHOES.map((s) => s.ar));

export const EU_SIZES = ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"];
export const QUICK_SIZES = ["39", "40", "41", "42", "43"];

export const ANATOMY_DATA = [
  {
    kicker: "Lớp 01 / Thân giày",
    title: "Vải lưới dệt vi điểm AeroKnit 3D",
    desc: "Cấu trúc sợi mono-mesh thoáng khí đa chiều giúp thoát nhiệt nhanh hơn 40%, ôm khít mu bàn chân mà không gây cấn ở ngón khi chạy dài.",
    m1Lbl: "Độ thoáng khí",
    m1Val: "94%",
    m2Lbl: "Cấu trúc dệt",
    m2Val: "1.8 mm",
  },
  {
    kicker: "Lớp 02 / Đệm giữa",
    title: "Đệm bọt nitơ Plushfoam siêu tới hạn",
    desc: "Nén khí nitơ mật độ cao tạo hàng triệu vi khoang đàn hồi, hấp thụ xung lực tiếp đất và hoàn trả 86% năng lượng cho bước sải tiếp theo.",
    m1Lbl: "Hoàn trả năng lượng",
    m1Val: "86%",
    m2Lbl: "Độ chênh gót–mũi",
    m2Val: "8 mm",
  },
  {
    kicker: "Lớp 03 / Mặt đế ngoài",
    title: "Cao su carbon GripLock đa hướng",
    desc: "Rãnh cắt xương cá bố trí tại vùng chịu lực mũi và gót ngoài, bám chặt cả trên đường nhựa ướt hay khi vào cua gấp tốc độ cao.",
    m1Lbl: "Độ bám đường ướt",
    m1Val: "96%",
    m2Lbl: "Độ dày gai đế",
    m2Val: "2.4 mm",
  },
  {
    kicker: "Lớp 04 / Cổ giày & Dây",
    title: "Dệt sinh thái EcoWeave mềm mại",
    desc: "Dây giày dẹt chống tuột và lớp đệm cổ gót dệt từ 68% sợi nhựa đại dương tái chế, giảm cọ xát mắt cá và giữ gót cố định.",
    m1Lbl: "Vật liệu tái chế",
    m1Val: "68%",
    m2Lbl: "Độ dày đệm gót",
    m2Val: "9.5 mm",
  },
];

export const ANATOMY_PINS = [
  { label: "AeroKnit 3D", aria: "Điểm 01 Vải AeroKnit 3D", left: "54%", top: "32%" },
  { label: "Plushfoam", aria: "Điểm 02 Đệm Plushfoam", left: "45%", top: "70%" },
  { label: "GripLock Carbon", aria: "Điểm 03 Đế GripLock Carbon", left: "70%", top: "80%" },
  { label: "EcoWeave", aria: "Điểm 04 Cổ giày EcoWeave", left: "28%", top: "38%" },
];

export const ADDONS = [
  { id: "sock", name: "Vớ chạy bộ AeroSock", price: 149000, desc: "Khử mùi, đệm gót mỏng" },
  { id: "care", name: "Bọt vệ sinh AeroKnit Nano", price: 189000, desc: "An toàn cho lưới 3D · 150ml" },
];

export const DEFAULT_ORDERS = [
  {
    id: "VLX-2026-8888",
    date: "18/12/2026",
    total: 2990000,
    status: 2,
    pay: "VNPAY QR",
    ship: "Tiêu chuẩn",
    items: [{ idx: 5, size: "41", qty: 1 }],
  },
];

export const DEFAULT_REVIEWS = [
  {
    name: "Nguyễn Minh Khang",
    city: "TP. Hồ Chí Minh",
    model: "Aero Drift",
    text: "Chạy half-marathon 21km với đôi Aero Drift mà chân vẫn nhẹ. Đế Plushfoam phản hồi rõ rệt, giao hỏa tốc 2H tại TP.HCM rất đúng giờ.",
  },
  {
    name: "Trần Thảo Vy",
    city: "Hà Nội",
    model: "Volt Surge",
    text: "Phối màu Volt Surge ngoài đời sắc nét và dễ nhận diện. Đế GripLock bám đường tốt cả hôm mưa nhẹ, vải AeroKnit 3D thoáng suốt buổi.",
  },
  {
    name: "Lê Hoàng Nam",
    city: "Đà Nẵng",
    model: "Wave Shift",
    text: "Áp mã GIAM10 giảm 10% hợp lý. Bảng size đo chuẩn từng centimet, đổi size miễn phí 30 ngày nên đặt mua trực tuyến rất yên tâm.",
  },
];

export const QUIZ_STEPS = [
  {
    q: "Mục đích sử dụng chính của bạn là gì?",
    opts: [
      { k: "city", t: "Chạy bộ đường phố", d: "Cự ly 5K–15K hằng ngày, ưu tiên độ êm ổn định" },
      { k: "race", t: "Đua tốc độ và Marathon", d: "Trọng lượng nhẹ, hoàn trả năng lượng cao" },
      { k: "daily", t: "Đi lại hằng ngày và Gym", d: "Thoáng khí, linh hoạt và dễ phối trang phục" },
    ],
  },
  {
    q: "Dáng bàn chân của bạn thuộc nhóm nào?",
    opts: [
      { k: "normal", t: "Bàn chân tiêu chuẩn", d: "Vòm chân trung bình, dễ chọn form giày" },
      { k: "wide", t: "Bàn chân bè ngang", d: "Cần mũi vải co giãn AeroKnit 3D" },
      { k: "high", t: "Vòm chân cao", d: "Cần lớp đệm Plushfoam giảm chấn tốt" },
    ],
  },
  {
    q: "Tông phối màu bạn ưu tiên?",
    opts: [
      { k: "min", t: "Tối giản trung tính", d: "Trắng, xám, đen hoặc cát nhạt" },
      { k: "bold", t: "Nổi bật ấm áp", d: "Cam lửa, xanh neon hoặc san hô" },
      { k: "cool", t: "Tone lạnh điềm tĩnh", d: "Xanh biển, xanh đêm hoặc băng giá" },
    ],
  },
];

export const SP_EVENTS = [
  { name: "Minh Quân · TP.HCM", idx: 5, sz: 42 },
  { name: "Lan Anh · Hà Nội", idx: 7, sz: 38 },
  { name: "Hoàng Phúc · Đà Nẵng", idx: 3, sz: 43 },
  { name: "Gia Huy · Cần Thơ", idx: 1, sz: 41 },
];

export const SIZE_TABLE = [
  [36, "4.5", "3.5", 22.5],
  [37, "5.0", "4.0", 23.2],
  [38, "6.0", "5.0", 24.0],
  [39, "6.5", "5.5", 24.5],
  [40, "7.0", "6.0", 25.2],
  [41, "8.0", "7.0", 26.0],
  [42, "8.5", "7.5", 26.7],
  [43, "9.5", "8.5", 27.5],
  [44, "10.0", "9.0", 28.2],
  [45, "11.0", "10.0", 29.0],
];

export const STORES = [
  {
    title: "TP. Hồ Chí Minh — Quận 1",
    address: "88 Nguyễn Huệ, P. Bến Nghé, Quận 1",
    hours: "08:30 – 22:00",
    hotline: "028 3888 6886",
    city: "TP.HCM — 88 Nguyễn Huệ, Q.1",
    open: 8.5,
    close: 22,
  },
  {
    title: "Hà Nội — Hoàn Kiếm",
    address: "24 Tràng Tiền, Q. Hoàn Kiếm, Hà Nội",
    hours: "09:00 – 21:30",
    hotline: "024 3999 6886",
    city: "Hà Nội — 24 Tràng Tiền, Hoàn Kiếm",
    open: 9,
    close: 21.5,
  },
  {
    title: "Đà Nẵng — Hải Châu",
    address: "112 Bạch Đằng, Q. Hải Châu, Đà Nẵng",
    hours: "09:00 – 21:30",
    hotline: "0236 3777 6886",
    city: "Đà Nẵng — 112 Bạch Đằng, Hải Châu",
    open: 9,
    close: 21.5,
  },
];

export const FAQS = [
  {
    q: "Cách chọn size giày VÉLOX chuẩn nhất?",
    a: "Form giày VÉLOX thiết kế chuẩn theo bàn chân người Việt (EU 36–45). Bạn có thể dùng công cụ quy đổi CM sang EU trong nút “Bảng size” để chọn chính xác. Nếu bàn chân bè ngang, hãy tăng thêm 0.5–1 size.",
  },
  {
    q: "Chính sách đổi trả 30 ngày miễn phí áp dụng thế nào?",
    a: "Bạn được đổi size hoặc đổi phối màu miễn phí trong 30 ngày kể từ ngày nhận hàng. Shipper VÉLOX sẽ giao đôi mới và thu hồi đôi cũ tận nơi.",
  },
  {
    q: "Cách vệ sinh giày vải lưới AeroKnit 3D?",
    a: "Nên giặt tay bằng nước lạnh với bàn chải lông mềm và dung dịch chuyên dụng. Tránh phơi trực tiếp dưới nắng gắt hoặc sấy nhiệt cao để giữ độ đàn hồi của lớp đệm Plushfoam.",
  },
  {
    q: "Quyền lợi tích điểm thành viên hạng Gold?",
    a: "Mỗi đơn hàng thành công được cộng thêm 150 điểm thưởng. Khi đạt 3.000 điểm sẽ thăng hạng Platinum với quyền lợi miễn phí vận chuyển trọn đời và ưu đãi sinh nhật 30%.",
  },
];

export const proxyUrl = (url, w) =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(url)}&w=${w}&q=85`;

export const fmtVnd = (n) => Number(n || 0).toLocaleString("vi-VN") + SHOP_CONFIG.currency;
export const fmtNum = (n) => Number(n || 0).toLocaleString("vi-VN");

export function calcEuSizeFromCm(cm) {
  const table = [
    [22.5, 36],
    [23.2, 37],
    [24.0, 38],
    [24.5, 39],
    [25.2, 40],
    [26.0, 41],
    [26.7, 42],
    [27.5, 43],
    [28.2, 44],
    [30, 45],
  ];
  const found = table.find(([max]) => cm <= max) || [30, 45];
  return found[1];
}

// Parse JSON an toàn từ cột palette_json / image_meta_json trong DB
function safeJsonParse(raw) {
  if (!raw || typeof raw !== "string") return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// Ánh xạ sản phẩm thật từ productService.getAll() sang cấu trúc hiển thị VÉLOX
export function mapBackendProductsToCatalog(apiProducts) {
  if (!Array.isArray(apiProducts) || apiProducts.length === 0) return [];
  // Hiển thị toàn bộ sản phẩm thật từ DB theo thứ tự ID tăng dần (sản phẩm mới sẽ là 13, 14...)
  const source = [...apiProducts].sort((a, b) => Number(a.id || 0) - Number(b.id || 0));

  return source.map((p, i) => {
    const template = SHOES[i % SHOES.length];
    const qty = Number(p.quantity ?? 0);
    const price = Number(p.price ?? template.price);
    const origPrice = p.origPrice != null ? Number(p.origPrice) : price;
    const salePct = p.salePercent != null ? Number(p.salePercent) : 0;
    const soldPct = null;
    const weightNum = p.weightGrams != null ? Number(p.weightGrams) : template.weightNum;
    const parsedPalette = safeJsonParse(p.paletteJson);
    const parsedImg = safeJsonParse(p.imageMetaJson);

    const isDirect = parsedImg?.type === "direct";
    const bbox =
      !isDirect && Array.isArray(parsedImg?.bbox) && parsedImg.bbox.length === 4
        ? parsedImg.bbox
        : template.bbox;
    const imgW = Number(parsedImg?.w) || template.w;
    const imgH = Number(parsedImg?.h) || template.h;
    const bw = bbox[2] - bbox[0];
    const bh = bbox[3] - bbox[1];
    const ar = isDirect ? 1.333 : (bw * imgW) / (bh * imgH);

    const stats = [
      p.cushionScore != null ? Number(p.cushionScore) : template.stats[0],
      p.lightweightScore != null ? Number(p.lightweightScore) : template.stats[1],
      p.gripScore != null ? Number(p.gripScore) : template.stats[2],
      p.breathabilityScore != null ? Number(p.breathabilityScore) : template.stats[3],
    ];

    const palette = parsedPalette
      ? { ...template.palette, ...parsedPalette, swatch: p.swatchHex || parsedPalette.swatch || template.palette.swatch }
      : p.swatchHex
      ? { ...template.palette, swatch: p.swatchHex }
      : template.palette;

    return {
      ...template,
      id: p.id,
      productId: p.id,
      skuCode: p.skuCode || template.num,
      num:
        typeof p.skuCode === "string" && p.skuCode.includes("-")
          ? p.skuCode.split("-").pop()
          : String(i + 1).padStart(2, "0"),
      model: p.name || template.model,
      colour: p.colorName || p.brandName || template.colour,
      purpose: p.purpose || template.purpose,
      purposeLbl: p.purposeLabel || p.categoryName || template.purposeLbl,
      weight: weightNum ? `${weightNum}g` : "—",
      weightGrams: p.weightGrams != null ? Number(p.weightGrams) : null,
      cushionScore: p.cushionScore != null ? Number(p.cushionScore) : null,
      weightNum,
      desc: p.description || template.desc,
      price,
      origPrice,
      salePct,
      soldPct,
      isNew: p.isNew != null ? Boolean(p.isNew) : false,
      stockQty: qty,
      stock:
        qty <= 0
          ? "Tạm hết hàng"
          : qty <= 5
          ? `Sắp hết (còn ${qty} sp)`
          : `Còn ${qty} sản phẩm`,
      lowStock: qty <= 5,
      stats,
      palette,
      type: parsedImg?.type || template.type,
      w: imgW,
      h: imgH,
      bbox,
      bw,
      bh,
      ar,
      url: parsedImg?.url || template.url,
      categoryName: p.categoryName || "",
      brandName: p.brandName || "",
      isBackendProduct: true,
    };
  });
}

export function loadVeloxStore() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return {
        cart: Array.isArray(s.cart) ? s.cart : [],
        addons: Array.isArray(s.addons) ? s.addons : [],
        wished: Array.isArray(s.wished) ? s.wished : [],
        points: Number(s.points) || 2230,
        orders: Array.isArray(s.orders) && s.orders.length ? s.orders : DEFAULT_ORDERS,
        recent: Array.isArray(s.recent) ? s.recent : [],
        bookings: Array.isArray(s.bookings) ? s.bookings : [],
        reviews: Array.isArray(s.reviews) && s.reviews.length ? s.reviews : DEFAULT_REVIEWS,
        revVotes: s.revVotes && typeof s.revVotes === "object" ? s.revVotes : {},
        theme: s.theme === "dark" ? "dark" : "light",
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    cart: [],
    addons: [],
    wished: [],
    points: 2230,
    orders: DEFAULT_ORDERS,
    recent: [],
    bookings: [],
    reviews: DEFAULT_REVIEWS,
    revVotes: {},
    theme: "light",
  };
}
