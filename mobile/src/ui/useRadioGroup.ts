import { useRef, type ComponentRef } from "react";
import { Platform, type KeyDownEvent, type View } from "react-native";

const steps: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

export function useRadioGroup<T>(
  values: T[],
  value: T | undefined,
  onChange: (value: T) => void,
  focusRef?: (radio: ComponentRef<typeof View> | null) => void,
) {
  const radios = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const selectedIndex = values.findIndex((option) => option === value);
  const tabStop = Math.max(selectedIndex, 0);

  return (index: number) => ({
    accessibilityRole: "radio" as const,
    "aria-checked": index === selectedIndex,
    onKeyDown: (event: KeyDownEvent) => {
      const step = steps[event.nativeEvent.key];
      if (step === undefined) {
        return;
      }
      event.preventDefault();
      const next = (index + step + values.length) % values.length;
      onChange(values[next]);
      radios.current[next]?.focus();
    },
    onPress: () => onChange(values[index]),
    ref: (radio: ComponentRef<typeof View> | null) => {
      radios.current[index] = radio;
      if (index === tabStop) {
        focusRef?.(radio);
      }
    },
    ...(Platform.OS === "web" && {
      tabIndex: index === tabStop ? (0 as const) : (-1 as const),
    }),
  });
}
