package com.example.product_service.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", length = 200, nullable = false)
    private String name;

    @Column(name = "price", precision = 18, scale = 2, nullable = false)
    private BigDecimal price;

    @Column(name = "quantity", nullable = false)
    private Integer quantity;

    @Column(name = "description", length = 1000)
    private String description;

    @ManyToOne
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @ManyToOne
    @JoinColumn(name = "brand_id", nullable = false)
    private Brand brand;

    // --- Các trường mở rộng phục vụ giao diện VÉLOX STUDIO ---
    @Column(name = "sku_code", length = 30)
    private String skuCode;

    @Column(name = "color_name", length = 100)
    private String colorName;

    @Column(name = "purpose", length = 30)
    private String purpose;

    @Column(name = "purpose_label", length = 60)
    private String purposeLabel;

    @Column(name = "weight_grams")
    private Integer weightGrams;

    @Column(name = "orig_price", precision = 18, scale = 2)
    private BigDecimal origPrice;

    @Column(name = "sale_percent")
    private Integer salePercent;

    @Column(name = "sold_percent")
    private Integer soldPercent;

    @Column(name = "is_new")
    private Boolean isNew;

    @Column(name = "stock_label", length = 120)
    private String stockLabel;

    @Column(name = "cushion_score")
    private Integer cushionScore;

    @Column(name = "lightweight_score")
    private Integer lightweightScore;

    @Column(name = "grip_score")
    private Integer gripScore;

    @Column(name = "breathability_score")
    private Integer breathabilityScore;

    @Column(name = "swatch_hex", length = 20)
    private String swatchHex;

    @Column(name = "palette_json", columnDefinition = "TEXT")
    private String paletteJson;

    @Column(name = "image_meta_json", columnDefinition = "LONGTEXT")
    private String imageMetaJson;
}
