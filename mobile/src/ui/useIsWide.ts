import { useWindowDimensions } from "react-native";

const wideFrom = 900;

export function useIsWide() {
  return useWindowDimensions().width >= wideFrom;
}
