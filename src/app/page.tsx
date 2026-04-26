"use client";

import { Player } from "@remotion/player";
import type { NextPage } from "next";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FC,
  type PointerEvent,
} from "react";
import { z } from "zod";
import {
  CompositionProps,
  defaultMyCompProps,
  DURATION_IN_FRAMES,
  TextBoxProps,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "../../types/constants";
import { Button } from "../components/Button";
import { RenderControls } from "../components/RenderControls";
import { Main } from "../remotion/MyComp/Main";

type AssetKind = "video" | "audio";
type BlobAsset = {
  url: string;
  pathname: string;
  name: string;
  size: number;
  uploadedAt: string;
};
type TextBox = z.infer<typeof TextBoxProps>;

const formatSize = (size: number) => `${(size / 1024 / 1024).toFixed(1)} MB`;

const getTextBoxHeight = (textBox: TextBox) => Math.round(textBox.fontSize * 1.45);

const Home: NextPage = () => {
  const [backgroundVideoUrl, setBackgroundVideoUrl] = useState<string | null>(
    defaultMyCompProps.backgroundVideoUrl,
  );
  const [musicUrl, setMusicUrl] = useState<string | null>(
    defaultMyCompProps.musicUrl,
  );
  const [textBoxes, setTextBoxes] = useState<TextBox[]>(
    defaultMyCompProps.textBoxes,
  );
  const [selectedTextBoxId, setSelectedTextBoxId] = useState<string>(
    defaultMyCompProps.textBoxes[0]?.id ?? "",
  );
  const [assets, setAssets] = useState<Record<AssetKind, BlobAsset[]>>({
    video: [],
    audio: [],
  });
  const [assetError, setAssetError] = useState<string | null>(null);
  const [uploadingKind, setUploadingKind] = useState<AssetKind | null>(null);
  const [uploadNames, setUploadNames] = useState<Record<AssetKind, string>>({
    video: "",
    audio: "",
  });
  const previewRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const inputProps: z.infer<typeof CompositionProps> = useMemo(() => {
    return {
      backgroundVideoUrl,
      musicUrl,
      textBoxes,
    };
  }, [backgroundVideoUrl, musicUrl, textBoxes]);

  const selectedTextBox = textBoxes.find((box) => box.id === selectedTextBoxId);

  const loadAssets = useCallback(async (kind: AssetKind) => {
    const response = await fetch(`/api/assets?kind=${kind}`);

    if (!response.ok) {
      throw new Error("Medien konnten nicht geladen werden.");
    }

    const data = (await response.json()) as { assets: BlobAsset[] };

    setAssets((current) => ({
      ...current,
      [kind]: data.assets,
    }));
  }, []);

  useEffect(() => {
    Promise.all([loadAssets("video"), loadAssets("audio")]).catch((err) => {
      setAssetError((err as Error).message);
    });
  }, [loadAssets]);

  const uploadAsset = async (kind: AssetKind, file: File, name: string) => {
    setAssetError(null);
    setUploadingKind(kind);

    try {
      const formData = new FormData();
      formData.append("kind", kind);
      formData.append("file", file);
      formData.append("name", name);

      const response = await fetch("/api/assets", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Upload fehlgeschlagen.");
      }

      const data = (await response.json()) as { asset: BlobAsset };
      setAssets((current) => ({
        ...current,
        [kind]: [data.asset, ...current[kind]],
      }));

      if (kind === "video") {
        setBackgroundVideoUrl(data.asset.url);
      } else {
        setMusicUrl(data.asset.url);
      }

      setUploadNames((current) => ({
        ...current,
        [kind]: "",
      }));
    } catch (err) {
      setAssetError((err as Error).message);
    } finally {
      setUploadingKind(null);
    }
  };

  const onFileChange =
    (kind: AssetKind) => async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = "";

      if (file) {
        await uploadAsset(kind, file, uploadNames[kind] || file.name);
      }
    };

  const deleteAsset = async (kind: AssetKind, asset: BlobAsset) => {
    setAssetError(null);

    try {
      const response = await fetch(`/api/assets?url=${encodeURIComponent(asset.url)}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Löschen fehlgeschlagen.");
      }

      setAssets((current) => ({
        ...current,
        [kind]: current[kind].filter((item) => item.url !== asset.url),
      }));

      if (kind === "video" && backgroundVideoUrl === asset.url) {
        setBackgroundVideoUrl(null);
      }

      if (kind === "audio" && musicUrl === asset.url) {
        setMusicUrl(null);
      }
    } catch (err) {
      setAssetError((err as Error).message);
    }
  };

  const updateTextBox = (id: string, patch: Partial<TextBox>) => {
    setTextBoxes((current) =>
      current.map((box) => (box.id === id ? { ...box, ...patch } : box)),
    );
  };

  const addTextBox = () => {
    const id = crypto.randomUUID();
    const box: TextBox = {
      id,
      text: "Neuer Text",
      x: 48,
      y: Math.min(1600, 120 + textBoxes.length * 180),
      width: 984,
      fontSize: 72,
      textColor: "#ffffff",
      backgroundColor: "#f00036",
    };

    setTextBoxes((current) => [...current, box]);
    setSelectedTextBoxId(id);
  };

  const removeTextBox = (id: string) => {
    setTextBoxes((current) => {
      const next = current.filter((box) => box.id !== id);
      setSelectedTextBoxId(next[0]?.id ?? "");
      return next;
    });
  };

  const onTextBoxPointerDown =
    (textBox: TextBox) => (event: PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      setSelectedTextBoxId(textBox.id);
      dragRef.current = {
        id: textBox.id,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startX: textBox.x,
        startY: textBox.y,
      };
    };

  const onTextBoxPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !previewRef.current) {
      return;
    }

    const rect = previewRef.current.getBoundingClientRect();
    const scale = VIDEO_WIDTH / rect.width;
    const drag = dragRef.current;
    const nextX = drag.startX + (event.clientX - drag.startClientX) * scale;
    const nextY = drag.startY + (event.clientY - drag.startClientY) * scale;
    const current = textBoxes.find((box) => box.id === drag.id);

    if (!current) {
      return;
    }

    updateTextBox(drag.id, {
      x: Math.round(Math.max(0, Math.min(VIDEO_WIDTH - current.width, nextX))),
      y: Math.round(
        Math.max(0, Math.min(VIDEO_HEIGHT - getTextBoxHeight(current), nextY)),
      ),
    });
  };

  const onTextBoxPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.releasePointerCapture(event.pointerId);
    dragRef.current = null;
  };

  const renderDisabledReason = backgroundVideoUrl
    ? undefined
    : "Wähle oder lade zuerst ein Background-Video hoch.";

  return (
    <main className="min-h-screen overflow-hidden bg-[#050505] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(240,0,54,0.30),transparent_32%),radial-gradient(circle_at_85%_15%,rgba(255,255,255,0.14),transparent_28%),linear-gradient(135deg,#050505_0%,#111111_48%,#050505_100%)]" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 lg:grid lg:grid-cols-[minmax(320px,430px)_1fr]">
        <section>
          <div className="mb-4">
            <p className="text-sm font-black uppercase tracking-[0.35em] text-[#f00036]">
              Reels Editor
            </p>
            <h1 className="mt-2 text-4xl font-black tracking-[-0.06em] text-white">
              6,4 Sekunden. 9:16. Bereit für Instagram.
            </h1>
            <p className="mt-3 text-sm leading-6 text-white/55">
              Upload, Timing und Text-Layer in einem kompakten Creator-Board.
              Play/Pause und Scrubber findest du direkt unter der Preview.
            </p>
          </div>

          <div
            ref={previewRef}
            className="relative aspect-9/16 overflow-hidden rounded-[34px] border border-white/10 bg-black shadow-[0_50px_160px_rgba(0,0,0,0.65)] ring-1 ring-white/10"
          >
            <Player
              component={Main}
              inputProps={inputProps}
              durationInFrames={DURATION_IN_FRAMES}
              fps={VIDEO_FPS}
              compositionHeight={VIDEO_HEIGHT}
              compositionWidth={VIDEO_WIDTH}
              style={{
                width: "100%",
                height: "100%",
              }}
              acknowledgeRemotionLicense
              autoPlay
              controls
              loop
            />
            <div className="pointer-events-none absolute inset-0">
              {textBoxes.map((textBox) => {
                const selected = textBox.id === selectedTextBoxId;

                return (
                  <div
                    key={textBox.id}
                    className={`pointer-events-auto absolute cursor-grab rounded-lg border-2 active:cursor-grabbing ${
                      selected
                        ? "border-white shadow-[0_0_0_3px_rgba(240,0,54,0.9)]"
                        : "border-transparent"
                    }`}
                    style={{
                      left: `${(textBox.x / VIDEO_WIDTH) * 100}%`,
                      top: `${(textBox.y / VIDEO_HEIGHT) * 100}%`,
                      width: `${(textBox.width / VIDEO_WIDTH) * 100}%`,
                      height: `${(getTextBoxHeight(textBox) / VIDEO_HEIGHT) * 100}%`,
                    }}
                    onPointerDown={onTextBoxPointerDown(textBox)}
                    onPointerMove={onTextBoxPointerMove}
                    onPointerUp={onTextBoxPointerUp}
                  />
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <RenderControls
              inputProps={inputProps}
              disabledReason={renderDisabledReason}
            />
          </div>
        </section>

        <section className="flex flex-col gap-5">
          {assetError ? (
            <div className="rounded-2xl border border-[#f00036]/40 bg-[#f00036]/10 p-4 text-sm font-semibold text-[#ff8aa0]">
              {assetError}
            </div>
          ) : null}

          <AssetLibrary
            assets={assets.video}
            kind="video"
            label="Background Video"
            selectedUrl={backgroundVideoUrl}
            uploadName={uploadNames.video}
            uploading={uploadingKind === "video"}
            onFileChange={onFileChange("video")}
            onUploadNameChange={(name) =>
              setUploadNames((current) => ({ ...current, video: name }))
            }
            onSelect={setBackgroundVideoUrl}
            onDelete={(asset) => deleteAsset("video", asset)}
          />

          <AssetLibrary
            assets={assets.audio}
            kind="audio"
            label="Musik"
            selectedUrl={musicUrl}
            uploadName={uploadNames.audio}
            uploading={uploadingKind === "audio"}
            onFileChange={onFileChange("audio")}
            onUploadNameChange={(name) =>
              setUploadNames((current) => ({ ...current, audio: name }))
            }
            onSelect={setMusicUrl}
            onDelete={(asset) => deleteAsset("audio", asset)}
          />

          <div className="rounded-[28px] border border-white/10 bg-white/4 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.22)] backdrop-blur">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black tracking-[-0.03em] text-white">
                  Textboxen
                </h2>
                <p className="text-sm text-white/55">
                  Ziehe Boxen in der Preview oder editiere Werte direkt.
                </p>
              </div>
              <Button onClick={addTextBox} secondary>
                Box hinzufügen
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {textBoxes.map((box, index) => (
                <button
                  key={box.id}
                  type="button"
                  onClick={() => setSelectedTextBoxId(box.id)}
                  className={`rounded-full border px-3 py-1 text-sm ${
                    box.id === selectedTextBoxId
                      ? "border-[#f00036] bg-[#f00036] text-white"
                      : "border-white/10 bg-black/20 text-white/65"
                  }`}
                >
                  Box {index + 1}
                </button>
              ))}
            </div>

            {selectedTextBox ? (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <label className="md:col-span-2">
                  <span className="text-sm font-bold text-white/75">Text</span>
                  <textarea
                    value={selectedTextBox.text}
                    onChange={(event) =>
                      updateTextBox(selectedTextBox.id, {
                        text: event.currentTarget.value,
                      })
                    }
                    className="mt-1 min-h-24 w-full rounded-2xl border border-white/10 bg-black/30 p-4 text-sm text-white outline-none transition focus:border-[#f00036] focus:bg-black/45"
                  />
                </label>

                <NumberField
                  label="X"
                  max={VIDEO_WIDTH - selectedTextBox.width}
                  min={0}
                  value={selectedTextBox.x}
                  onChange={(value) =>
                    updateTextBox(selectedTextBox.id, { x: value })
                  }
                />
                <NumberField
                  label="Y"
                  max={VIDEO_HEIGHT - getTextBoxHeight(selectedTextBox)}
                  min={0}
                  value={selectedTextBox.y}
                  onChange={(value) =>
                    updateTextBox(selectedTextBox.id, { y: value })
                  }
                />
                <NumberField
                  label="Breite"
                  max={VIDEO_WIDTH}
                  min={1}
                  value={selectedTextBox.width}
                  onChange={(value) =>
                    updateTextBox(selectedTextBox.id, { width: value })
                  }
                />
                <NumberField
                  label="Schriftgröße"
                  max={220}
                  min={12}
                  value={selectedTextBox.fontSize}
                  onChange={(value) =>
                    updateTextBox(selectedTextBox.id, { fontSize: value })
                  }
                />
                <ColorField
                  label="Hintergrund"
                  value={selectedTextBox.backgroundColor}
                  onChange={(value) =>
                    updateTextBox(selectedTextBox.id, {
                      backgroundColor: value,
                    })
                  }
                />
                <ColorField
                  label="Textfarbe"
                  value={selectedTextBox.textColor}
                  onChange={(value) =>
                    updateTextBox(selectedTextBox.id, { textColor: value })
                  }
                />

                <div className="md:col-span-2">
                  <Button
                    onClick={() => removeTextBox(selectedTextBox.id)}
                    secondary
                  >
                    Ausgewählte Box löschen
                  </Button>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-white/55">
                Noch keine Textbox vorhanden.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
};

const AssetLibrary: FC<{
  assets: BlobAsset[];
  kind: AssetKind;
  label: string;
  selectedUrl: string | null;
  uploadName: string;
  uploading: boolean;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onUploadNameChange: (name: string) => void;
  onSelect: (url: string) => void;
  onDelete: (asset: BlobAsset) => void;
}> = ({
  assets,
  kind,
  label,
  selectedUrl,
  uploadName,
  uploading,
  onFileChange,
  onUploadNameChange,
  onSelect,
  onDelete,
}) => {
  return (
    <div className="rounded-[28px] border border-white/10 bg-white/4 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.22)] backdrop-blur">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-black tracking-[-0.03em] text-white">
            {label}
          </h2>
          <p className="text-sm text-white/55">
            Lokal auswählen, danach bleibt die Datei in Blob verfügbar.
          </p>
        </div>
        <label className="inline-flex h-10 cursor-pointer items-center rounded-full border border-white/15 bg-white px-5 text-sm font-black text-black transition-all hover:scale-[1.02] hover:bg-[#f00036] hover:text-white">
          {uploading ? "Upload..." : "Upload"}
          <input
            className="sr-only"
            type="file"
            accept={`${kind}/*`}
            disabled={uploading}
            onChange={onFileChange}
          />
        </label>
      </div>

      <label className="mt-4 block">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/45">
          Name beim Speichern
        </span>
        <input
          type="text"
          value={uploadName}
          onChange={(event) => onUploadNameChange(event.currentTarget.value)}
          placeholder={
            kind === "video" ? "z.B. Cabrio Hook 01" : "z.B. Trap Beat kurz"
          }
          className="mt-2 w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition focus:border-[#f00036] focus:bg-black/45"
        />
      </label>

      <div className="mt-4 flex flex-col gap-2">
        {assets.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-white/45">
            Noch keine Datei hochgeladen.
          </p>
        ) : null}
        {assets.map((asset) => (
          <div
            key={asset.url}
            className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition ${
              selectedUrl === asset.url
                ? "border-[#f00036] bg-[#f00036]/15"
                : "border-white/10 bg-black/20 hover:border-white/25"
            }`}
          >
            <button
              type="button"
              className="min-w-0 flex-1 text-left"
              onClick={() => onSelect(asset.url)}
            >
              <span className="block truncate text-sm font-black text-white">
                {asset.name}
              </span>
              <span className="text-xs text-white/45">
                {formatSize(asset.size)}
              </span>
            </button>
            <button
              type="button"
              className="rounded-full px-3 py-1 text-sm font-bold text-[#ff5b7e] transition hover:bg-[#f00036]/15"
              onClick={() => onDelete(asset)}
            >
              Löschen
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const NumberField: FC<{
  label: string;
  max?: number;
  min?: number;
  value: number;
  onChange: (value: number) => void;
}> = ({ label, max, min, value, onChange }) => {
  const clamp = (nextValue: number) => {
    if (Number.isNaN(nextValue)) {
      return value;
    }

    return Math.min(max ?? nextValue, Math.max(min ?? nextValue, nextValue));
  };

  return (
    <label>
      <span className="text-sm font-bold text-white/75">{label}</span>
      <input
        max={max}
        min={min}
        type="number"
        value={value}
        onChange={(event) => onChange(clamp(Number(event.currentTarget.value)))}
        className="mt-1 w-full rounded-2xl border border-white/10 bg-black/30 p-3 text-sm text-white outline-none transition focus:border-[#f00036] focus:bg-black/45"
      />
    </label>
  );
};

const ColorField: FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
}> = ({ label, value, onChange }) => {
  return (
    <label>
      <span className="text-sm font-bold text-white/75">{label}</span>
      <div className="mt-1 flex gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          className="h-11 w-14 rounded-2xl border border-white/10 bg-black/30"
        />
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-black/30 p-3 text-sm text-white outline-none transition focus:border-[#f00036] focus:bg-black/45"
        />
      </div>
    </label>
  );
};

export default Home;
