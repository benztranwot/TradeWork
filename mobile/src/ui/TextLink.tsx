import { Link, type LinkProps } from "expo-router";
import { StyleSheet } from "react-native";

import { colors } from "./theme";

export function TextLink(props: LinkProps) {
  return <Link {...props} style={styles.link} />;
}

const styles = StyleSheet.create({
  link: {
    alignSelf: "flex-start",
    color: colors.primary,
    fontSize: 16,
    lineHeight: 24,
    paddingVertical: 10,
  },
});
