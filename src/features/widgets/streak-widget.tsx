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
  const iconColor = fireIsLit
    ? "#F9A649"
    : props.state === "rest"
      ? "#26332E"
      : "#2A2E30";
  const statusColor =
    props.state === "done"
      ? "#6EE7B7"
      : props.state === "pending"
        ? "#F9A649"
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

  return (
    <TextButton
      onClick={() => ({ ...props })}
      modifiers={[
        fillMaxSize(),
        background("#111314"),
        cornerRadius(props.wide ? 24 : 18),
        paddingAll(props.wide ? 16 : 6),
      ]}
    >
      {props.wide ? (
        <Column modifiers={[fillMaxSize()]}>
          <Text
            color="#9AA0A3"
            maxLines={1}
            overflow="ellipsis"
            style={{ fontSize: 13 }}
          >
            {props.empty ? "Commit" : title}
          </Text>
          <Spacer modifiers={[size(1, 8)]} />
          {props.empty ? (
            <Text color="#F4F6F5" style={{ fontSize: 15 }}>
              Belum ada item. Buka Commit untuk memilih.
            </Text>
          ) : props.kind === "group" ? (
            <Row verticalAlignment="center">
              <Column>
                <Row verticalAlignment="center">
                  <Text color={iconColor} style={{ fontSize: 32 }}>
                    {fireIsLit ? "🔥" : "♨"}
                  </Text>
                  <Spacer modifiers={[size(8, 1)]} />
                  <Column>
                    <Text
                      color="#F4F6F5"
                      style={{ fontSize: 36, fontWeight: "bold" }}
                    >
                      {props.currentStreak}
                    </Text>
                    <Text color="#7C8184" style={{ fontSize: 12 }}>
                      hari
                    </Text>
                  </Column>
                </Row>
                <Text
                  color={stale ? "#7C8184" : statusColor}
                  maxLines={1}
                  overflow="ellipsis"
                  style={{ fontSize: 12, fontWeight: "bold" }}
                >
                  {stale ? `Data terakhir · ${props.date}` : statusText}
                </Text>
              </Column>
              <Box
                modifiers={[width(1), fillMaxHeight(), background("#232628")]}
              />
              <Spacer modifiers={[size(12, 1)]} />
              <Column>
                {props.members?.slice(0, 4).map((member, index) => (
                  <Text
                    key={`${member.name}-${index}`}
                    color={member.done ? "#6EE7B7" : "#9AA0A3"}
                    maxLines={1}
                    overflow="ellipsis"
                    style={{ fontSize: 12 }}
                  >
                    {member.done ? "✓" : "○"} {member.name}
                  </Text>
                ))}
                {props.members && props.members.length > 4 ? (
                  <Text color="#7C8184" style={{ fontSize: 11 }}>
                    +{props.members.length - 4} more
                  </Text>
                ) : null}
              </Column>
            </Row>
          ) : (
            <>
              <Row verticalAlignment="center">
                <Text color={iconColor} style={{ fontSize: 40 }}>
                  {fireIsLit ? "🔥" : "♨"}
                </Text>
                <Spacer modifiers={[size(12, 1)]} />
                <Column>
                  <Text
                    color="#F4F6F5"
                    style={{ fontSize: 42, fontWeight: "bold" }}
                  >
                    {props.currentStreak}
                  </Text>
                  <Text color="#7C8184" style={{ fontSize: 13 }}>
                    hari
                  </Text>
                </Column>
              </Row>
              <Spacer modifiers={[size(1, 8)]} />
              <Text
                color={stale ? "#7C8184" : statusColor}
                maxLines={1}
                overflow="ellipsis"
                style={{ fontSize: 13, fontWeight: "bold" }}
              >
                {stale ? `Data terakhir · ${props.date}` : statusText}
              </Text>
            </>
          )}
        </Column>
      ) : (
        <Row modifiers={[fillMaxSize()]} verticalAlignment="center">
          {props.empty ? (
            <Text color="#68E39B" style={{ fontSize: 24 }}>
              🔥
            </Text>
          ) : (
            <Text color={iconColor} style={{ fontSize: 27 }}>
              {fireIsLit ? "🔥" : "♨"}
            </Text>
          )}
          {!props.empty ? (
            <>
              <Spacer modifiers={[size(6, 1)]} />
              <Column>
                <Text
                  color="#F4F6F5"
                  style={{ fontSize: 24, fontWeight: "bold" }}
                >
                  {props.currentStreak}
                </Text>
                <Text color="#9AA0A3" style={{ fontSize: 9 }}>
                  hari
                </Text>
              </Column>
            </>
          ) : null}
          <Spacer modifiers={[size(10, 1)]} />
          <Column>
            <Text
              color={props.empty ? "#F4F6F5" : "#9AA0A3"}
              maxLines={1}
              overflow="ellipsis"
              style={{ fontSize: 12, fontWeight: props.empty ? "bold" : "normal" }}
            >
              {props.empty ? "Commit" : title}
            </Text>
            <Text
              color={props.empty || stale ? "#7C8184" : statusColor}
              maxLines={1}
              overflow="ellipsis"
              style={{ fontSize: 8, fontWeight: "bold" }}
            >
              {props.empty
                ? "Tap untuk memilih"
                : stale
                  ? "Data lama"
                  : statusText}
            </Text>
          </Column>
        </Row>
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
