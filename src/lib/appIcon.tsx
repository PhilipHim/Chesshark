import { ImageResponse } from "next/og";

export function appIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#2a6db2",
          color: "#ff6f61",
          fontSize: size * 0.68,
          lineHeight: 1,
          paddingBottom: size * 0.04,
        }}
      >
        ♞
      </div>
    ),
    { width: size, height: size },
  );
}
