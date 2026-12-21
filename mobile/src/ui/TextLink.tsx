import { Link, type LinkProps } from "expo-router";
import { createThemedStyles } from "./ThemeContext";

export function TextLink(props: LinkProps) {
  const styles = useStyles();
  return <Link {...props} style={styles.link} />;
}

const useStyles = createThemedStyles(({ colors }) => ({
  link: {
    alignSelf: "flex-start",
    color: colors.primary,
    fontSize: 16,
    lineHeight: 24,
    paddingVertical: 10,
  },
}));
