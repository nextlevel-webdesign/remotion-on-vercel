import { z } from "zod";
export const COMP_NAME = "MyComp";

export const TextBoxProps = z.object({
  id: z.string(),
  text: z.string(),
  x: z.number().min(0),
  y: z.number().min(0),
  width: z.number().min(1),
  fontSize: z.number().min(12).max(220),
  textColor: z.string(),
  backgroundColor: z.string(),
});

export const CompositionProps = z.object({
  backgroundVideoUrl: z.string().url().nullable(),
  musicUrl: z.string().url().nullable(),
  textBoxes: z.array(TextBoxProps),
});

export const defaultMyCompProps: z.infer<typeof CompositionProps> = {
  backgroundVideoUrl: null,
  musicUrl: null,
  textBoxes: [
    {
      id: "headline",
      text: "Mieter zahlen deine Immos ab",
      x: 42,
      y: 42,
      width: 996,
      fontSize: 74,
      textColor: "#ffffff",
      backgroundColor: "#000000",
    },
    {
      id: "hook",
      text: "Kaum einer spricht darüber...",
      x: 34,
      y: 980,
      width: 1012,
      fontSize: 82,
      textColor: "#ffffff",
      backgroundColor: "#f00036",
    },
  ],
};

export const DURATION_IN_FRAMES = 192;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_FPS = 30;
