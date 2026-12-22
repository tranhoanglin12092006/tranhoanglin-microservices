package com.example.product_service.config;

import com.example.product_service.entity.Brand;
import com.example.product_service.entity.Category;
import com.example.product_service.entity.News;
import com.example.product_service.entity.Product;
import com.example.product_service.entity.ProductImage;
import com.example.product_service.repository.BrandRepository;
import com.example.product_service.repository.CategoryRepository;
import com.example.product_service.repository.NewsRepository;
import com.example.product_service.repository.ProductImageRepository;
import com.example.product_service.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.util.List;

@Configuration
public class DataSeeder {

    private static final String BASE = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/";
    private static final String SHEET_A = BASE + "hf_20261206_111544_6033edfa-72b6-4565-bea5-98af606a7577.png";
    private static final String SHEET_B = BASE + "hf_20261206_071531_25726926-dfbe-42fd-9a1b-4d359b7cbfd6.png";
    private static final String SINGLE_VOLT = BASE + "hf_20261206_064931_d6df0d15-119a-4b3c-92ab-fa3f5edaa476.png";

    private Product veloxShoe(
            String sku, String name, String colour, String purpose, String purposeLbl,
            int weightGrams, String price, String origPrice, int salePct, Integer soldPct,
            boolean isNew, int qty, String stockLabel, String desc,
            int c, int l, int g, int b, String swatch,
            String paletteJson, String imageMetaJson,
            Category category, Brand brand) {
        Product p = new Product();
        p.setSkuCode(sku);
        p.setName(name);
        p.setColorName(colour);
        p.setPurpose(purpose);
        p.setPurposeLabel(purposeLbl);
        p.setWeightGrams(weightGrams);
        p.setPrice(new BigDecimal(price));
        p.setOrigPrice(new BigDecimal(origPrice));
        p.setSalePercent(salePct);
        p.setSoldPercent(soldPct);
        p.setIsNew(isNew);
        p.setQuantity(qty);
        p.setStockLabel(stockLabel);
        p.setDescription(desc);
        p.setCushionScore(c);
        p.setLightweightScore(l);
        p.setGripScore(g);
        p.setBreathabilityScore(b);
        p.setSwatchHex(swatch);
        p.setPaletteJson(paletteJson);
        p.setImageMetaJson(imageMetaJson);
        p.setCategory(category);
        p.setBrand(brand);
        return p;
    }

    @Bean
    CommandLineRunner seedProductData(
            CategoryRepository categoryRepository,
            BrandRepository brandRepository,
            ProductRepository productRepository,
            ProductImageRepository productImageRepository,
            NewsRepository newsRepository) {
        return args -> {
            // Đảm bảo có danh mục & thương hiệu VÉLOX STUDIO
            Category veloxCategory = categoryRepository.findAll().stream()
                    .filter(c -> "Giày chạy bộ".equalsIgnoreCase(c.getName()))
                    .findFirst()
                    .orElseGet(() -> {
                        Category c = new Category(null, "Giày chạy bộ", "Giày chạy bộ hiệu năng cao VÉLOX STUDIO");
                        c.setSlug("giay-chay-bo");
                        c.setSortOrder(1);
                        c.setActive(true);
                        return categoryRepository.save(c);
                    });

            Brand veloxBrand = brandRepository.findAll().stream()
                    .filter(b -> "VÉLOX STUDIO".equalsIgnoreCase(b.getName()))
                    .findFirst()
                    .orElseGet(() -> {
                        Brand b = new Brand(null, "VÉLOX STUDIO", "Thương hiệu giày chạy bộ hiệu năng cao Việt Nam");
                        b.setSlug("velox-studio");
                        b.setCountry("Việt Nam");
                        b.setWebsiteUrl("https://veloxstudio.vn");
                        b.setSortOrder(1);
                        b.setActive(true);
                        return brandRepository.save(b);
                    });

            // Seed 12 phối màu VÉLOX STUDIO đầy đủ trường (idempotent theo sku_code)
            boolean hasVeloxShoes = productRepository.findAll().stream()
                    .anyMatch(p -> "VLX-01".equals(p.getSkuCode()));

            if (!hasVeloxShoes) {
                List<Product> veloxProducts = productRepository.saveAll(List.of(
                        veloxShoe("VLX-01", "Polar Glide", "Băng Giá", "long", "Đường dài", 218, "3190000.00", "3590000.00", 0, null, false, 18, "Còn hàng · Giao 2H",
                                "Tối ưu cho các buổi chạy dài cuối tuần với đệm bọt nitơ êm ái và gam xám băng trung tính.",
                                92, 94, 88, 93, "#8EA2BE",
                                "{\"stageBg\":\"#ECEFF4\",\"stageWell\":\"#E0E6EE\",\"spot\":\"#8EA2BE\",\"stageInk\":\"#171E2E\",\"stageSub\":\"#4B5568\",\"stageMuted\":\"#5A6578\",\"stageLine\":\"rgba(23,30,46,0.10)\",\"btnBg\":\"#171E2E\",\"btnInk\":\"#F5F7FA\",\"shadow\":\"rgba(23,30,46,0.16)\",\"accent\":\"#4A6FA5\",\"accentInk\":\"#315282\",\"darkAccent\":\"#98B7E4\",\"swatch\":\"#8EA2BE\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.3516,0.0582,0.6364,0.4401],\"url\":\"" + SHEET_A + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-02", "Wave Shift", "Sóng Biển", "speed", "Tốc độ", 212, "2890000.00", "3690000.00", 22, 78, true, 12, "Còn hàng · Giao 2H",
                                "Phối màu tốc độ nhẹ 212g, thân lưới AeroKnit 3D thoáng khí tối đa cho bài chạy tempo.",
                                93, 95, 91, 96, "#63A8CC",
                                "{\"stageBg\":\"#EAF2F6\",\"stageWell\":\"#DCE9F0\",\"spot\":\"#63A8CC\",\"stageInk\":\"#10283A\",\"stageSub\":\"#425E70\",\"stageMuted\":\"#526C7D\",\"stageLine\":\"rgba(16,40,58,0.10)\",\"btnBg\":\"#10283A\",\"btnInk\":\"#F2F8FB\",\"shadow\":\"rgba(16,40,58,0.16)\",\"accent\":\"#207A96\",\"accentInk\":\"#166179\",\"darkAccent\":\"#6EC8E8\",\"swatch\":\"#63A8CC\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.6815,0.5214,0.9823,0.9264],\"url\":\"" + SHEET_B + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-03", "Moss Trail", "Rêu Phong", "long", "Đường dài", 224, "3290000.00", "3590000.00", 0, null, false, 15, "Còn hàng · Giao 2H",
                                "Tăng cường rãnh bám GripLock Carbon đa hướng cho mặt đường ẩm và cung đường hỗn hợp.",
                                91, 90, 96, 89, "#ABA066",
                                "{\"stageBg\":\"#F1EFE5\",\"stageWell\":\"#E6E2D3\",\"spot\":\"#ABA066\",\"stageInk\":\"#242312\",\"stageSub\":\"#55533A\",\"stageMuted\":\"#706D54\",\"stageLine\":\"rgba(36,35,18,0.10)\",\"btnBg\":\"#242312\",\"btnInk\":\"#F7F5EE\",\"shadow\":\"rgba(36,35,18,0.16)\",\"accent\":\"#6B732D\",\"accentInk\":\"#52591F\",\"darkAccent\":\"#C5CC7B\",\"swatch\":\"#ABA066\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.3482,0.0539,0.6501,0.4572],\"url\":\"" + SHEET_B + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-04", "Volt Surge", "Điện Quang", "speed", "Tốc độ", 208, "2890000.00", "3890000.00", 26, 88, false, 4, "Sắp hết size 41–42",
                                "Phiên bản nhẹ nhất dòng VÉLOX (208g) thiết kế riêng cho cự ly tốc độ và thi đấu marathon.",
                                96, 97, 94, 95, "#B8DE42",
                                "{\"stageBg\":\"#1B1D1A\",\"stageWell\":\"#252823\",\"spot\":\"#B8DE42\",\"stageInk\":\"#F2F2EC\",\"stageSub\":\"#B6B9B0\",\"stageMuted\":\"#8E9187\",\"stageLine\":\"rgba(242,242,236,0.12)\",\"btnBg\":\"#F2F2EC\",\"btnInk\":\"#161615\",\"shadow\":\"rgba(0,0,0,0.42)\",\"accent\":\"#B8DE42\",\"accentInk\":\"#465C00\",\"darkAccent\":\"#C8ED4C\",\"swatch\":\"#B8DE42\"}",
                                "{\"type\":\"single\",\"w\":2048,\"h\":1360,\"bbox\":[0.166,0.0824,0.832,0.9294],\"url\":\"" + SINGLE_VOLT + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-05", "Dune Pacer", "Cát Sa Mạc", "long", "Đường dài", 220, "3190000.00", "3590000.00", 0, null, false, 16, "Còn hàng · Giao 2H",
                                "Sắc cát ấm dễ phối đồ hằng ngày kết hợp lớp đệm bền bỉ giữ dáng sau nhiều trăm km.",
                                92, 91, 93, 90, "#C5976E",
                                "{\"stageBg\":\"#F3EDE6\",\"stageWell\":\"#E7DDD2\",\"spot\":\"#C5976E\",\"stageInk\":\"#2A1E15\",\"stageSub\":\"#5D4A3B\",\"stageMuted\":\"#7A6656\",\"stageLine\":\"rgba(42,30,21,0.10)\",\"btnBg\":\"#2A1E15\",\"btnInk\":\"#F8F4EF\",\"shadow\":\"rgba(58,36,20,0.16)\",\"accent\":\"#8F5D34\",\"accentInk\":\"#704623\",\"darkAccent\":\"#DFB48E\",\"swatch\":\"#C5976E\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.016,0.0557,0.3168,0.4572],\"url\":\"" + SHEET_B + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-06", "Aero Drift", "Lửa Hồng", "speed", "Tốc độ", 215, "2990000.00", "3790000.00", 21, 84, false, 5, "Sắp hết size 42",
                                "Giày chạy bộ đệm bọt nitơ siêu nhẹ 215g với thân lưới AeroKnit 3D thoáng khí và đế GripLock.",
                                95, 96, 92, 95, "#DF7D57",
                                "{\"stageBg\":\"#F4EAE5\",\"stageWell\":\"#EBE0D9\",\"spot\":\"#DF7D57\",\"stageInk\":\"#1E1815\",\"stageSub\":\"#574841\",\"stageMuted\":\"#73645D\",\"stageLine\":\"rgba(30,24,21,0.10)\",\"btnBg\":\"#161615\",\"btnInk\":\"#F5F5F2\",\"shadow\":\"rgba(68,34,20,0.18)\",\"accent\":\"#C2461A\",\"accentInk\":\"#A33610\",\"darkAccent\":\"#F09068\",\"swatch\":\"#DF7D57\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.0297,0.0591,0.3162,0.4392],\"url\":\"" + SHEET_A + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-07", "Reef Dash", "San Hô", "speed", "Tốc độ", 214, "3290000.00", "3690000.00", 0, null, true, 14, "Còn hàng · Giao 2H",
                                "Trọng tâm thấp cùng mũi giày cong nhẹ hỗ trợ chuyển bước nhanh khi bứt tốc trên đường nhựa.",
                                94, 95, 90, 94, "#E26E60",
                                "{\"stageBg\":\"#F5EAE8\",\"stageWell\":\"#EBDAD6\",\"spot\":\"#E26E60\",\"stageInk\":\"#2B1715\",\"stageSub\":\"#64423E\",\"stageMuted\":\"#81605C\",\"stageLine\":\"rgba(43,23,21,0.10)\",\"btnBg\":\"#2B1715\",\"btnInk\":\"#FAF3F2\",\"shadow\":\"rgba(76,24,18,0.16)\",\"accent\":\"#B84237\",\"accentInk\":\"#942E25\",\"darkAccent\":\"#F29285\",\"swatch\":\"#E26E60\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.0291,0.5248,0.3162,0.9084],\"url\":\"" + SHEET_A + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-08", "Bloom Rise", "Hoa Hồng", "long", "Đường dài", 216, "3190000.00", "3590000.00", 0, null, true, 19, "Còn hàng · Giao 2H",
                                "Vải lưới đan thoáng khí 95% kết hợp cổ chân lót mềm cho cảm giác dễ chịu trên đường chạy dài.",
                                93, 94, 89, 95, "#DF94AA",
                                "{\"stageBg\":\"#F4ECEF\",\"stageWell\":\"#EADFDF\",\"spot\":\"#DF94AA\",\"stageInk\":\"#2A1820\",\"stageSub\":\"#624651\",\"stageMuted\":\"#7E636E\",\"stageLine\":\"rgba(42,24,32,0.10)\",\"btnBg\":\"#2A1820\",\"btnInk\":\"#FAF4F6\",\"shadow\":\"rgba(72,26,42,0.15)\",\"accent\":\"#A64B68\",\"accentInk\":\"#8A3651\",\"darkAccent\":\"#EBACC0\",\"swatch\":\"#DF94AA\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.3482,0.5214,0.6501,0.9255],\"url\":\"" + SHEET_B + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-09", "Ruby Pulse", "Đỏ Rượu", "long", "Đường dài", 222, "3290000.00", "3690000.00", 0, null, false, 11, "Còn hàng · Giao 2H",
                                "Tông đỏ rượu trầm cùng phần gót ổn định giúp giữ trục bàn chân vững vàng suốt cự ly 21K.",
                                92, 93, 91, 92, "#AE5467",
                                "{\"stageBg\":\"#F2EAEC\",\"stageWell\":\"#E6DADE\",\"spot\":\"#AE5467\",\"stageInk\":\"#281319\",\"stageSub\":\"#5B3B44\",\"stageMuted\":\"#785A63\",\"stageLine\":\"rgba(40,19,25,0.10)\",\"btnBg\":\"#281319\",\"btnInk\":\"#F9F3F4\",\"shadow\":\"rgba(60,18,28,0.16)\",\"accent\":\"#822F42\",\"accentInk\":\"#692132\",\"darkAccent\":\"#E392A4\",\"swatch\":\"#AE5467\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.6809,0.0539,0.9823,0.4572],\"url\":\"" + SHEET_B + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-10", "Lilac Float", "Oải Hương", "long", "Đường dài", 215, "3190000.00", "3590000.00", 0, null, false, 17, "Còn hàng · Giao 2H",
                                "Cân bằng giữa độ êm cao 95% và trọng lượng nhẹ 215g cho cả chạy phục hồi lẫn đi lại hằng ngày.",
                                95, 95, 88, 94, "#9B89D0",
                                "{\"stageBg\":\"#EFEDF5\",\"stageWell\":\"#E3DFEE\",\"spot\":\"#9B89D0\",\"stageInk\":\"#1E1930\",\"stageSub\":\"#504868\",\"stageMuted\":\"#6D6684\",\"stageLine\":\"rgba(30,25,48,0.10)\",\"btnBg\":\"#1E1930\",\"btnInk\":\"#F6F5FA\",\"shadow\":\"rgba(36,26,64,0.16)\",\"accent\":\"#6652A8\",\"accentInk\":\"#4F3C8C\",\"darkAccent\":\"#C2B3F0\",\"swatch\":\"#9B89D0\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.6747,0.0591,0.9623,0.4401],\"url\":\"" + SHEET_A + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-11", "Dusk Racer", "Xanh Đêm", "speed", "Tốc độ", 210, "2990000.00", "3790000.00", 21, 74, false, 3, "Sắp hết size 40–41",
                                "Thiết kế chuyên biệt cho các buổi chạy tối và thi đấu tốc độ với độ bám carbon vượt trội.",
                                94, 96, 95, 93, "#3B508C",
                                "{\"stageBg\":\"#182038\",\"stageWell\":\"#212B4A\",\"spot\":\"#E0B83E\",\"stageInk\":\"#F2F1EC\",\"stageSub\":\"#B6BCD0\",\"stageMuted\":\"#8D96B2\",\"stageLine\":\"rgba(242,241,236,0.12)\",\"btnBg\":\"#F2F1EC\",\"btnInk\":\"#182038\",\"shadow\":\"rgba(4,8,22,0.45)\",\"accent\":\"#E0B83E\",\"accentInk\":\"#7A5A00\",\"darkAccent\":\"#EBC85A\",\"swatch\":\"#3B508C\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.3527,0.524,0.6364,0.9092],\"url\":\"" + SHEET_A + "\"}",
                                veloxCategory, veloxBrand),
                        veloxShoe("VLX-12", "Mono Flux", "Đơn Sắc", "long", "Đường dài", 217, "3290000.00", "3690000.00", 0, null, true, 20, "Còn hàng · Giao 2H",
                                "Phối màu đơn sắc tối giản phù hợp cả đường chạy lẫn trang phục thường nhật.",
                                92, 94, 92, 94, "#8F8F8B",
                                "{\"stageBg\":\"#EFEFEE\",\"stageWell\":\"#E4E4E2\",\"spot\":\"#8F8F8B\",\"stageInk\":\"#161615\",\"stageSub\":\"#4E4E4A\",\"stageMuted\":\"#6A6A64\",\"stageLine\":\"rgba(22,22,21,0.10)\",\"btnBg\":\"#161615\",\"btnInk\":\"#F5F5F2\",\"shadow\":\"rgba(0,0,0,0.15)\",\"accent\":\"#3F3F3B\",\"accentInk\":\"#2A2A27\",\"darkAccent\":\"#D4D4CE\",\"swatch\":\"#8F8F8B\"}",
                                "{\"type\":\"sheet\",\"w\":3504,\"h\":2336,\"bbox\":[0.016,0.5231,0.3168,0.9264],\"url\":\"" + SHEET_B + "\"}",
                                veloxCategory, veloxBrand)
                ));

                for (Product p : veloxProducts) {
                    String imgUrl = "VLX-04".equals(p.getSkuCode()) ? SINGLE_VOLT : (p.getImageMetaJson().contains(SHEET_B) ? SHEET_B : SHEET_A);
                    productImageRepository.save(new ProductImage(null, p, imgUrl));
                }
            }

            // Seed 3 bài viết tin tức VÉLOX STUDIO nếu bảng news đang trống
            if (newsRepository.count() == 0) {
                News n1 = new News();
                n1.setTitle("Công nghệ đệm Plushfoam Nitơ: Bước tiến mới cho runner Việt");
                n1.setSlug("cong-nghe-dem-plushfoam-nito");
                n1.setCategory("Công nghệ");
                n1.setSummary("Tìm hiểu cách bọt nitơ siêu nhẹ giúp hoàn trả 84% năng lượng và giảm áp lực khớp gối trên cự ly 21K – 42K.");
                n1.setContent("Đế đệm Plushfoam thế hệ mới của VÉLOX STUDIO sử dụng quy trình bơm nitơ áp suất cao để tạo cấu trúc bọt đồng nhất.\n\nNhờ đó, mỗi đôi giày giữ được trọng lượng chỉ từ 208g–224g nhưng vẫn êm ái rõ rệt ở những km cuối.\n\nKết hợp với mặt đế GripLock Carbon đa hướng, giày mang lại độ bám chắc chắn cả trên mặt đường nhựa khô lẫn đường ẩm sau mưa.");
                n1.setThumbnailUrl(SINGLE_VOLT);
                n1.setAuthor("VÉLOX Lab");
                n1.setPublished(true);
                n1.setViews(128);

                News n2 = new News();
                n2.setTitle("Hướng dẫn chọn size giày chạy bộ chuẩn theo chiều dài bàn chân");
                n2.setSlug("huong-dan-chon-size-giay-chay-bo");
                n2.setCategory("Hướng dẫn");
                n2.setSummary("Khi chạy đường dài bàn chân thường nở thêm 0.5–1cm. Đây là mẹo chọn size EU thoải mái nhất để tránh đau móng.");
                n2.setContent("Để chọn đúng size giày chạy bộ, bạn nên đo chiều dài bàn chân vào cuối ngày — lúc chân có kích thước lớn nhất.\n\nHãy đặt gót chân sát tường, đánh dấu điểm dài nhất của ngón chân và cộng thêm khoảng 0.5cm đến 1cm dự phòng.\n\nNếu bạn đang chạy cự ly bán marathon (21K) trở lên, hãy ưu tiên tăng thêm 0.5 size so với giày đi lại hằng ngày.");
                n2.setThumbnailUrl(SHEET_A);
                n2.setAuthor("Coach Minh Quân");
                n2.setPublished(true);
                n2.setViews(94);

                News n3 = new News();
                n3.setTitle("Ra mắt bộ sưu tập 12 phối màu VÉLOX STUDIO mùa cuối năm");
                n3.setSlug("ra-mat-bo-suu-tap-12-phoi-mau-velox");
                n3.setCategory("Tin tức");
                n3.setSummary("Từ Volt Surge bứt tốc đến Polar Glide tối giản — khám phá bảng màu mới nhất lấy cảm hứng từ thiên nhiên và đường chạy đêm.");
                n3.setContent("Mùa giải cuối năm, VÉLOX STUDIO giới thiệu trọn bộ 12 phối màu thuộc hai nhóm chính: Tốc độ (speed) và Đường dài (long).\n\nTất cả đều được trang bị thân lưới AeroKnit 3D thoáng khí tối đa, dễ phối đồ hằng ngày lẫn thi đấu chuyên nghiệp.\n\nBạn có thể đặt mua trực tuyến ngay trên cửa hàng và theo dõi lịch sử đơn hàng trực tiếp trong trang tài khoản.");
                n3.setThumbnailUrl(SHEET_B);
                n3.setAuthor("VÉLOX Editorial");
                n3.setPublished(true);
                n3.setViews(215);

                newsRepository.saveAll(List.of(n1, n2, n3));
            }
        };
    }
}
