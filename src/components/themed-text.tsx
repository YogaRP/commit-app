import { Text, type TextProps } from "react-native";

import type { ThemeColor } from "@/constants/theme";

export type ThemedTextProps = TextProps & {
  type?:
    | "default"
    | "title"
    | "small"
    | "smallBold"
    | "subtitle"
    | "link"
    | "linkPrimary"
    | "code";
  themeColor?: ThemeColor;
  className?: string;
};

const typeClasses = {
  small: "text-sm leading-5 font-medium",
  smallBold: "text-sm leading-5 font-bold",
  default: "text-base leading-6 font-medium",
  title: "text-5xl leading-[52px] font-semibold",
  subtitle: "text-[28px] leading-[44px] font-semibold",
  link: "text-sm leading-[30px]",
  linkPrimary: "text-sm leading-[30px]",
  code: "text-xs font-mono font-bold",
} as const;

const themeColorClasses: Record<ThemeColor, string> = {
  text: "text-[#F4F6FB]",
  background: "text-[#111318]",
  backgroundElement: "text-[#191C22]",
  backgroundSelected: "text-[#22262E]",
  textSecondary: "text-[#AAB1BF]",
};

export function ThemedText({
  style,
  type = "default",
  themeColor = "text",
  className,
  ...rest
}: ThemedTextProps) {
  const hasTextColorClass = className
    ?.split(/\s+/)
    .some(
      (name) =>
        name.startsWith("text-[#") ||
        /^text-(white|black|transparent|current|inherit|[a-z]+-\d{2,3})$/.test(
          name,
        ),
    );
  const resolvedColor = hasTextColorClass
    ? ""
    : type === "linkPrimary"
      ? "text-[#3c87f7]"
      : themeColorClasses[themeColor];

  return (
    <Text
      className={[resolvedColor, typeClasses[type], className]
        .filter(Boolean)
        .join(" ")}
      style={style}
      {...rest}
    />
  );
}
