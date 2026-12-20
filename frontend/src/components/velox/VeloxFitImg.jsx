import { useState } from "react";
import { proxyUrl } from "../../data/veloxData";

// Component cắt vùng ảnh giày từ sprite sheet HOẶC hiển thị ảnh trực tiếp (upload / HTTP link)
export default function VeloxFitImg({ shoe, width, sharedBoxAr = null }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Ảnh trực tiếp (upload Base64 hoặc link HTTP/HTTPS do admin thêm)
  if (shoe?.type === "direct" && shoe?.url) {
    return (
      <div
        className={`fit${loaded || failed ? " loaded" : ""}`}
        style={{ position: "relative", width: "100%", height: "100%", paddingTop: sharedBoxAr ? undefined : "68%" }}
      >
        {failed ? (
          <svg
            viewBox="0 0 120 72"
            width="100%"
            height="100%"
            style={{ position: "absolute", inset: 0, opacity: 0.25 }}
            aria-hidden="true"
          >
            <path
              d="M12 52 C22 50 30 28 42 28 C52 28 56 36 68 38 C86 41 100 40 108 50 L108 56 L12 56 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
        ) : (
          <img
            src={shoe.url}
            alt={shoe.model || "Sản phẩm"}
            loading="lazy"
            className={loaded ? "loaded" : ""}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "contain",
              opacity: loaded ? 1 : 0,
            }}
          />
        )}
      </div>
    );
  }

  const [x0, y0] = shoe.bbox;
  const wrapStyle = {};
  if (sharedBoxAr) {
    if (shoe.ar >= sharedBoxAr) {
      const hPct = (sharedBoxAr / shoe.ar) * 100;
      wrapStyle.width = "100%";
      wrapStyle.height = `${hPct}%`;
      wrapStyle.top = `${100 - hPct}%`;
      wrapStyle.left = "0";
    } else {
      const wPct = (shoe.ar / sharedBoxAr) * 100;
      wrapStyle.height = "100%";
      wrapStyle.width = `${wPct}%`;
      wrapStyle.left = `${(100 - wPct) / 2}%`;
      wrapStyle.top = "0";
    }
  } else {
    wrapStyle.paddingTop = `${100 / shoe.ar}%`;
  }

  return (
    <div className={`fit${loaded || failed ? " loaded" : ""}`} style={wrapStyle}>
      {failed ? (
        <svg
          viewBox="0 0 120 72"
          width="100%"
          height="100%"
          style={{ position: "absolute", inset: 0, opacity: 0.25 }}
          aria-hidden="true"
        >
          <path
            d="M12 52 C22 50 30 28 42 28 C52 28 56 36 68 38 C86 41 100 40 108 50 L108 56 L12 56 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      ) : (
        <img
          src={proxyUrl(shoe.url, width)}
          alt={`${shoe.model} — ${shoe.colour}`}
          loading={width > 1600 ? "eager" : "lazy"}
          decoding="async"
          className={loaded ? "loaded" : ""}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{
            width: `${100 / shoe.bw}%`,
            height: `${100 / shoe.bh}%`,
            left: `${(-x0 / shoe.bw) * 100}%`,
            top: `${(-y0 / shoe.bh) * 100}%`,
          }}
        />
      )}
    </div>
  );
}
