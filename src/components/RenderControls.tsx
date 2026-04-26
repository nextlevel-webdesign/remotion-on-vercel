import { z } from "zod";
import { COMP_NAME, CompositionProps } from "../../types/constants";
import { useRendering } from "../helpers/use-rendering";
import { AlignEnd } from "./AlignEnd";
import { Button } from "./Button";
import { InputContainer } from "./Container";
import { DownloadButton } from "./DownloadButton";
import { ErrorComp } from "./Error";
import { ProgressBar } from "./ProgressBar";
import { Spacing } from "./Spacing";

export const RenderControls: React.FC<{
  inputProps: z.infer<typeof CompositionProps>;
  disabledReason?: string;
}> = ({ inputProps, disabledReason }) => {
  const { renderMedia, state, undo } = useRendering(COMP_NAME, inputProps);
  const disabled = state.status === "invoking" || Boolean(disabledReason);

  return (
    <InputContainer>
      {state.status === "init" ||
      state.status === "invoking" ||
      state.status === "error" ? (
        <>
          <AlignEnd className="mt-4">
            <Button
              disabled={disabled}
              loading={state.status === "invoking"}
              onClick={renderMedia}
            >
              Reel rendern
            </Button>
          </AlignEnd>
          {disabledReason ? (
            <p className="mt-3 text-sm text-white/50">{disabledReason}</p>
          ) : null}
          {state.status === "invoking" ? (
            <>
              <Spacing></Spacing>
              <div
                style={{
                  fontSize: 14,
                  lineHeight: 1.5,
                  minHeight: "2.5em",
                  marginBottom: 8,
                }}
              >
                <div className="text-white/70">
                  {state.phase}
                  {state.progress < 1
                    ? ` ${Math.max(Math.round(state.progress * 100), 1)}%`
                    : null}
                </div>
                <div
                  className="text-xs text-white/40"
                  style={{ visibility: state.subtitle ? "visible" : "hidden" }}
                >
                  {state.subtitle ?? "\u00A0"}
                </div>
              </div>
              <ProgressBar progress={state.progress} />
            </>
          ) : null}
          {state.status === "error" ? (
            <ErrorComp message={state.error.message}></ErrorComp>
          ) : null}
        </>
      ) : null}
      {state.status === "done" ? (
        <>
          <ProgressBar progress={1} />
          <Spacing></Spacing>
          <AlignEnd>
            <DownloadButton undo={undo} state={state}></DownloadButton>
          </AlignEnd>
        </>
      ) : null}
    </InputContainer>
  );
};
