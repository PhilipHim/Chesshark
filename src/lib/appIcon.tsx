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
          background: "linear-gradient(145deg, #81b64c 0%, #4e7a2a 100%)",
          color: "#fff",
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
