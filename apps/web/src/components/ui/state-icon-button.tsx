"use client";

import {
  Basket,
  CircleNotch,
  type Icon,
} from "@phosphor-icons/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

export type StateIconButtonState = "default" | "loading" | "filled";

export interface StateIconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  state?: StateIconButtonState;
  defaultState?: StateIconButtonState;
  onStateChange?: (state: StateIconButtonState) => void;
  returnToDefaultOnFinish?: boolean;
  finishDuration?: number;
  defaultLabel?: ReactNode;
  loadingLabel?: ReactNode;
  filledLabel?: ReactNode;
  iconSize?: number;
  iconSet?: Partial<Record<StateIconButtonState, Icon>>;
  variant?: "primary" | "outline";
}

const icons: Record<StateIconButtonState, Icon> = {
  default: Basket,
  loading: CircleNotch,
  filled: Basket,
};

const confetti = [
  { left: "8%", top: "36%", color: "bg-lime" },
  { left: "26%", top: "5%", color: "bg-platinum" },
  { left: "50%", top: "-10%", color: "bg-lime" },
  { left: "74%", top: "5%", color: "bg-platinum" },
  { left: "92%", top: "36%", color: "bg-lime" },
];

function FilledBasketIcon({ size }: { size: number }) {
  return (
    <span className="relative inline-flex" style={{ width: size, height: size }}>
      <span
        className="pointer-events-none absolute"
        style={{
          width: size * 1.5,
          height: size * 0.9,
          left: -size * 0.25,
          top: -size * 0.3,
        }}
        aria-hidden="true"
      >
        {confetti.map((item, index) => (
          <span
            key={index}
            className={`absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${item.color} animate-in zoom-in-75 duration-300`}
            style={{ left: item.left, top: item.top, animationDelay: `${index * 45}ms` }}
          />
        ))}
      </span>
      <Basket size={size} weight="fill" aria-hidden="true" />
    </span>
  );
}

export function StateIconButton({
  state: controlledState,
  defaultState = "default",
  onStateChange,
  returnToDefaultOnFinish = false,
  finishDuration = 1600,
  defaultLabel = "Adicionar à cesta",
  loadingLabel = "Adicionando…",
  filledLabel = "Adicionado à cesta",
  iconSize = 18,
  iconSet,
  variant = "primary",
  className = "",
  disabled,
  ...props
}: StateIconButtonProps) {
  const [uncontrolledState, setUncontrolledState] =
    useState<StateIconButtonState>(defaultState);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const state = controlledState ?? uncontrolledState;
  const Icon = icons[state];
  const CustomIcon = iconSet?.[state];
  const RenderIcon = CustomIcon ?? Icon;
  const label =
    state === "loading"
      ? loadingLabel
      : state === "filled"
        ? filledLabel
        : defaultLabel;

  const changeState = useCallback((nextState: StateIconButtonState) => {
    if (controlledState === undefined) setUncontrolledState(nextState);
    onStateChange?.(nextState);
  }, [controlledState, onStateChange]);

  useEffect(() => {
    if (!returnToDefaultOnFinish || state !== "filled") return;
    resetTimer.current = setTimeout(() => changeState(defaultState), finishDuration);
    return () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, [changeState, defaultState, finishDuration, returnToDefaultOnFinish, state]);

  return (
    <button
      {...props}
      type={props.type ?? "button"}
      disabled={disabled || state === "loading"}
      className={`inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-button px-6 text-sm font-semibold transition disabled:cursor-wait disabled:opacity-60 ${variant === "outline" ? "border border-border bg-background text-pine hover:border-jungle hover:text-jungle" : "bg-jungle text-platinum hover:bg-primary-hover"} ${className}`}
      aria-live="polite"
    >
      <span className="flex w-full items-center justify-center gap-2">
        <span className="flex size-5 shrink-0 items-center justify-center">
          <span key={state} className="inline-flex animate-in zoom-in-75 duration-200">
            {state === "filled" && !CustomIcon ? (
              <FilledBasketIcon size={iconSize} />
            ) : (
              <RenderIcon
                size={iconSize}
                aria-hidden="true"
                className={state === "loading" ? "animate-spin" : undefined}
              />
            )}
          </span>
        </span>
        <span className="min-w-0 flex-1 text-center">{label}</span>
      </span>
    </button>
  );
}
