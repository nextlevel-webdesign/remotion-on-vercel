import { AbsoluteFill, Audio, OffthreadVideo } from "remotion";
import { z } from "zod";
import { CompositionProps } from "../../../types/constants";

export const Main = ({
  backgroundVideoUrl,
  musicUrl,
  textBoxes,
}: z.infer<typeof CompositionProps>) => {
  return (
    <AbsoluteFill className="bg-black">
      {backgroundVideoUrl ? (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          <OffthreadVideo
            src={backgroundVideoUrl}
            muted
            style={{
              height: "100%",
              width: "auto",
            }}
          />
        </AbsoluteFill>
      ) : (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            background:
              "linear-gradient(160deg, #101010 0%, #2b2b2b 45%, #050505 100%)",
            color: "white",
            fontFamily: "sans-serif",
            fontSize: 54,
            fontWeight: 800,
            textAlign: "center",
            padding: 80,
          }}
        >
          Background-Video auswählen
        </AbsoluteFill>
      )}

      {musicUrl ? <Audio src={musicUrl} /> : null}

      {textBoxes.map((textBox) => (
        <div
          key={textBox.id}
          style={{
            position: "absolute",
            left: textBox.x,
            top: textBox.y,
            width: textBox.width,
            backgroundColor: textBox.backgroundColor,
            boxSizing: "border-box",
            color: textBox.textColor,
            fontFamily: '"Neue Plak Comp", Impact, sans-serif',
            fontSize: textBox.fontSize,
            fontWeight: 900,
            letterSpacing: "-0.035em",
            lineHeight: 0.9,
            padding: `${Math.round(textBox.fontSize * 0.22)}px ${Math.round(
              textBox.fontSize * 0.28,
            )}px`,
            textAlign: "left",
            textTransform: "none",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {textBox.text}
        </div>
      ))}

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.18) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
