import {
  Box,
  Column,
  Row,
  Spacer,
  Text,
  TextButton,
} from "@expo/ui/jetpack-compose";
import {
  background,
  cornerRadius,
  fillMaxHeight,
  fillMaxSize,
  fillMaxWidth,
  padding,
  paddingAll,
  size,
  width,
} from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";

export type WidgetStreakProps = {
  slot: number;
  empty: boolean;
  kind: "activity" | "group";
  id: string;
  name: string;
  currentStreak: number;
  state: "done" | "pending" | "rest" | "broken";
  date: string;
  availability?: "active" | "inactive" | "archived" | "needs-update";
  members?: { name: string; done: boolean }[];
  progress?: { done: number; total: number };
  wide?: boolean;
};

const initialProps = (slot: number, wide = false): WidgetStreakProps => ({
  slot,
  empty: true,
  kind: "activity",
  id: "",
  name: "",
  currentStreak: 0,
  state: "broken",
  date: "",
  wide,
});

function StreakWidget(props: WidgetStreakProps) {
  "widget";

  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  const stale = !props.empty && props.date !== today;
  const fireIsLit = !stale && props.state === "done";
  const title = props.kind === "group" ? `GRUP · ${props.name}` : props.name;
  const flameGlyph = fireIsLit ? "🔥" : "♨";
  const flameColor = fireIsLit
    ? "#F9A649"
    : props.state === "rest"
      ? "#5C6663"
      : "#7C8184";
  const statusText =
    props.availability === "archived"
      ? "Item diarsipkan"
      : props.availability === "inactive"
        ? "Tidak aktif"
        : props.availability === "needs-update"
          ? "Perlu diperbarui"
          : props.state === "done"
            ? "Selesai hari ini"
            : props.state === "pending"
              ? props.kind === "group" && props.progress
                ? `${props.progress.done}/${props.progress.total} selesai`
                : "Belum selesai"
              : props.state === "rest"
                ? "Hari libur · aman"
                : "Mulai lagi hari ini";
  const statusLabel = props.empty
    ? "Tap untuk memilih"
    : stale
      ? `Data ${props.date}`
      : props.state === "done"
        ? `✓ ${statusText}`
        : statusText;
  const pillBackground =
    props.empty || stale
      ? "#232628"
      : props.state === "done"
        ? "#DDF6E9"
        : props.state === "rest"
          ? "#262A2C"
          : "#303436";
  const pillTextColor = props.empty
    ? "#9AA0A3"
    : stale
      ? "#8B9092"
      : props.state === "done"
        ? "#0B3223"
        : props.state === "rest"
          ? "#AEB4B6"
          : "#F4F6F5";

  return (
    <TextButton
      onClick={() => ({ ...props })}
      modifiers={[
        fillMaxSize(),
        background("#151718"),
        cornerRadius(props.wide ? 26 : 22),
        paddingAll(props.wide ? 14 : 10),
      ]}
    >
      {props.wide ? (
        <Column modifiers={[fillMaxSize()]} verticalArrangement="spaceBetween">
          <Text
            color="#F4F6F5"
            maxLines={1}
            overflow="ellipsis"
            style={{ fontSize: 14, fontWeight: "bold" }}
          >
            {props.empty ? "Commit" : title}
          </Text>
          {props.empty ? (
            <Text color="#9AA0A3" style={{ fontSize: 13 }}>
              Belum ada item. Buka Commit untuk memilih.
            </Text>
          ) : props.kind === "group" ? (
            <Row verticalAlignment="center">
              <Row
                verticalAlignment="center"
                horizontalArrangement={{ spacedBy: 10 }}
              >
                <Text color={flameColor} style={{ fontSize: 30 }}>
                  {flameGlyph}
                </Text>
                <Column>
                  <Text
                    color="#F4F6F5"
                    style={{ fontSize: 32, fontWeight: "bold" }}
                  >
                    {props.currentStreak}
                  </Text>
                  <Text color="#9AA0A3" style={{ fontSize: 11 }}>
                    hari
                  </Text>
                </Column>
              </Row>
              <Spacer modifiers={[size(12, 1)]} />
              <Box
                modifiers={[width(1), fillMaxHeight(), background("#24282A")]}
              />
              <Spacer modifiers={[size(12, 1)]} />
              <Column>
                {props.members?.slice(0, 3).map((member, index) => (
                  <Text
                    key={`${member.name}-${index}`}
                    color={member.done ? "#6EE7B7" : "#9AA0A3"}
                    maxLines={1}
                    overflow="ellipsis"
                    style={{ fontSize: 11 }}
                  >
                    {member.done ? "✓" : "○"} {member.name}
                  </Text>
                ))}
                {props.members && props.members.length > 3 ? (
                  <Text color="#7C8184" style={{ fontSize: 10 }}>
                    +{props.members.length - 3} lain
                  </Text>
                ) : null}
              </Column>
            </Row>
          ) : (
            <Row
              verticalAlignment="center"
              horizontalArrangement={{ spacedBy: 10 }}
            >
              <Text color={flameColor} style={{ fontSize: 34 }}>
                {flameGlyph}
              </Text>
              <Column>
                <Text
                  color="#F4F6F5"
                  style={{ fontSize: 34, fontWeight: "bold" }}
                >
                  {props.currentStreak}
                </Text>
                <Text color="#9AA0A3" style={{ fontSize: 11 }}>
                  hari
                </Text>
              </Column>
            </Row>
          )}
          <Box
            modifiers={[
              fillMaxWidth(),
              background(pillBackground),
              cornerRadius(11),
              padding(8, 4, 8, 4),
            ]}
            contentAlignment="center"
          >
            <Text
              color={pillTextColor}
              maxLines={1}
              overflow="ellipsis"
              style={{ fontSize: 10, fontWeight: "bold", textAlign: "center" }}
            >
              {statusLabel}
            </Text>
          </Box>
        </Column>
      ) : (
        <Column modifiers={[fillMaxSize()]} verticalArrangement="spaceBetween">
          <Text
            color="#F4F6F5"
            maxLines={1}
            overflow="ellipsis"
            style={{ fontSize: 13, fontWeight: "bold" }}
          >
            {props.empty ? "Commit" : title}
          </Text>
          <Row
            verticalAlignment="center"
            horizontalArrangement={{ spacedBy: 8 }}
          >
            <Text
              color={props.empty ? "#68E39B" : flameColor}
              style={{ fontSize: 32 }}
            >
              {props.empty ? "🔥" : flameGlyph}
            </Text>
            {props.empty ? null : (
              <Column>
                <Text
                  color="#F4F6F5"
                  style={{ fontSize: 28, fontWeight: "bold" }}
                >
                  {props.currentStreak}
                </Text>
                <Text color="#9AA0A3" style={{ fontSize: 10 }}>
                  hari
                </Text>
              </Column>
            )}
          </Row>
          <Box
            modifiers={[
              fillMaxWidth(),
              background(pillBackground),
              cornerRadius(10),
              padding(6, 4, 6, 4),
            ]}
            contentAlignment="center"
          >
            <Text
              color={pillTextColor}
              maxLines={1}
              overflow="ellipsis"
              style={{ fontSize: 10, fontWeight: "bold", textAlign: "center" }}
            >
              {statusLabel}
            </Text>
          </Box>
        </Column>
      )}
    </TextButton>
  );
}

export const streakWidgets = [
  createWidget("StreakSlot1", StreakWidget, initialProps(1)),
  createWidget("StreakSlot2", StreakWidget, initialProps(2)),
  createWidget("StreakSlot3", StreakWidget, initialProps(3)),
  createWidget("StreakSlot4", StreakWidget, initialProps(4)),
  createWidget("StreakSlot5", StreakWidget, initialProps(5)),
  createWidget("StreakSlot6", StreakWidget, initialProps(6)),
  createWidget("StreakSlot7", StreakWidget, initialProps(7)),
  createWidget("StreakSlot8", StreakWidget, initialProps(8)),
];

export const wideStreakWidgets = [
  createWidget("StreakSlot1Wide", StreakWidget, initialProps(1, true)),
  createWidget("StreakSlot2Wide", StreakWidget, initialProps(2, true)),
  createWidget("StreakSlot3Wide", StreakWidget, initialProps(3, true)),
  createWidget("StreakSlot4Wide", StreakWidget, initialProps(4, true)),
  createWidget("StreakSlot5Wide", StreakWidget, initialProps(5, true)),
  createWidget("StreakSlot6Wide", StreakWidget, initialProps(6, true)),
  createWidget("StreakSlot7Wide", StreakWidget, initialProps(7, true)),
  createWidget("StreakSlot8Wide", StreakWidget, initialProps(8, true)),
];
