import React from "react";
import { z } from "zod/v4";
import {
  action,
  createLibrary,
  defineComponent,
  defineFunction,
  tagSchemaId,
  useIsStreaming,
  useTriggerAction,
} from "@openuidev/react-lang";

/* ---------- shared ---------- */
const node = z.any();
tagSchemaId(node, "Node");
const children = z.array(node);

const C = {
  ink: "#F4F4F6",
  muted: "#9A9AA8",
  faint: "#6E6E7E",
  line: "rgba(255,255,255,0.08)",
  card: "#15151C",
  card2: "#1B1B24",
  accent: "#3DDC97",
  accentDim: "rgba(61,220,151,0.12)",
  amber: "#FFC46B",
  blue: "#7FB2FF",
};

const money = (n: number) => {
  const v = Math.round(Number(n) || 0);
  return "\u20B9" + v.toLocaleString("en-IN");
};

/* ---------- layout ---------- */
const Col = defineComponent({
  name: "Col",
  description: "Vertical stack of blocks. The page root.",
  props: z.object({
    children,
    gap: z.number().optional(),
    align: z.enum(["start", "center", "end"]).optional(),
  }),
  component: ({ props, renderNode }) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: props.gap == null ? 18 : props.gap * 4,
        alignItems: props.align === "center" ? "center" : props.align === "end" ? "flex-end" : "stretch",
      }}
    >
      {renderNode(props.children)}
    </div>
  ),
});

const Row = defineComponent({
  name: "Row",
  description: "Horizontal row. Use justify to push ends apart.",
  props: z.object({
    children,
    gap: z.number().optional(),
    justify: z.enum(["start", "between", "end", "center"]).optional(),
    align: z.enum(["start", "center", "end"]).optional(),
    wrap: z.boolean().optional(),
  }),
  component: ({ props, renderNode }) => (
    <div
      style={{
        display: "flex",
        flexDirection: "row",
        flexWrap: props.wrap ? "wrap" : "nowrap",
        gap: props.gap == null ? 8 : props.gap * 4,
        justifyContent:
          props.justify === "between" ? "space-between" : props.justify === "end" ? "flex-end" : props.justify === "center" ? "center" : "flex-start",
        alignItems: props.align === "center" ? "center" : props.align === "end" ? "flex-end" : "flex-start",
        minWidth: 0,
      }}
    >
      {renderNode(props.children)}
    </div>
  ),
});

const Card = defineComponent({
  name: "Card",
  description: "A rounded surface that groups one block of content.",
  props: z.object({
    children,
    gap: z.number().optional(),
    tone: z.enum(["default", "flat", "payer", "quiet"]).optional(),
  }),
  component: ({ props, renderNode }) => {
    const tone = props.tone ?? "default";
    return (
      <div
        style={{
          background: tone === "payer" ? "linear-gradient(180deg, rgba(61,220,151,0.10), rgba(61,220,151,0.03))" : tone === "quiet" ? "transparent" : C.card,
          border: `1px solid ${tone === "payer" ? "rgba(61,220,151,0.35)" : C.line}`,
          borderRadius: 16,
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: props.gap == null ? 12 : props.gap * 4,
          minWidth: 0,
        }}
      >
        {renderNode(props.children)}
      </div>
    );
  },
});

const Divider = defineComponent({
  name: "Divider",
  description: "A thin line between blocks.",
  props: z.object({}),
  component: () => <div style={{ height: 1, background: C.line, width: "100%" }} />,
});

/* ---------- text ---------- */
const Title = defineComponent({
  name: "Title",
  description: "A heading. xl for the page title, lg for a section, md for a card heading.",
  props: z.object({
    text: z.string(),
    size: z.enum(["xl", "lg", "md"]).optional(),
  }),
  component: ({ props }) => {
    const size = props.size ?? "lg";
    const px = size === "xl" ? 26 : size === "lg" ? 20 : 16;
    return (
      <div style={{ fontSize: px, fontWeight: 650, letterSpacing: "-0.02em", color: C.ink, lineHeight: 1.2 }}>
        {props.text}
      </div>
    );
  },
});

const Text = defineComponent({
  name: "Text",
  description: "Body text. tone muted for secondary lines.",
  props: z.object({
    text: z.string(),
    tone: z.enum(["default", "muted", "strong"]).optional(),
    size: z.enum(["sm", "md"]).optional(),
  }),
  component: ({ props }) => (
    <div
      style={{
        fontSize: props.size === "sm" ? 13 : 14.5,
        lineHeight: 1.45,
        color: props.tone === "muted" ? C.muted : C.ink,
        fontWeight: props.tone === "strong" ? 600 : 400,
      }}
    >
      {props.text}
    </div>
  ),
});

const Caption = defineComponent({
  name: "Caption",
  description: "Tiny uppercase label above a value.",
  props: z.object({ text: z.string() }),
  component: ({ props }) => (
    <div style={{ fontSize: 10.5, letterSpacing: "0.09em", textTransform: "uppercase", color: C.faint, fontWeight: 600 }}>
      {props.text}
    </div>
  ),
});

const Badge = defineComponent({
  name: "Badge",
  description: "A small pill for a quick fact.",
  props: z.object({
    text: z.string(),
    tone: z.enum(["default", "green", "amber", "blue"]).optional(),
  }),
  component: ({ props }) => {
    const tone = props.tone ?? "default";
    const fg = tone === "green" ? C.accent : tone === "amber" ? C.amber : tone === "blue" ? C.blue : C.muted;
    const bg = tone === "green" ? C.accentDim : tone === "amber" ? "rgba(255,196,107,0.12)" : tone === "blue" ? "rgba(127,178,255,0.12)" : "rgba(255,255,255,0.05)";
    return (
      <span style={{ fontSize: 11.5, fontWeight: 600, color: fg, background: bg, border: `1px solid ${C.line}`, borderRadius: 999, padding: "4px 9px", whiteSpace: "nowrap" }}>
        {props.text}
      </span>
    );
  },
});

const Money = defineComponent({
  name: "Money",
  description: "A rupee amount. lg for a headline number.",
  props: z.object({
    amount: z.number(),
    size: z.enum(["sm", "md", "lg"]).optional(),
    tone: z.enum(["default", "muted", "green"]).optional(),
  }),
  component: ({ props }) => {
    const size = props.size ?? "md";
    return (
      <span
        style={{
          fontSize: size === "lg" ? 24 : size === "sm" ? 13 : 15,
          fontWeight: size === "lg" ? 700 : 600,
          color: props.tone === "green" ? C.accent : props.tone === "muted" ? C.muted : C.ink,
          fontVariantNumeric: "tabular-nums",
          whiteSpace: "nowrap",
        }}
      >
        {money(props.amount)}
      </span>
    );
  },
});

const Stat = defineComponent({
  name: "Stat",
  description: "A labelled number for a summary strip.",
  props: z.object({
    label: z.string(),
    value: z.string(),
    hint: z.string().optional(),
  }),
  component: ({ props }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
      <Caption text={props.label} />
      <div style={{ fontSize: 17, fontWeight: 650, color: C.ink, fontVariantNumeric: "tabular-nums" }}>{props.value}</div>
      {props.hint ? <div style={{ fontSize: 11.5, color: C.faint }}>{props.hint}</div> : null}
    </div>
  ),
});

/* ---------- interactive ---------- */
const Chip = defineComponent({
  name: "Chip",
  description: "A tappable person pill. active means this person shares the item. Wire the tap with @Set and @Toggle on a $variable.",
  props: z.object({
    label: z.string(),
    active: z.boolean(),
    action: action().optional(),
  }),
  component: ({ props }) => {
    const trigger = useTriggerAction();
    const streaming = useIsStreaming();
    const on = !!props.active;
    return (
      <button
        type="button"
        disabled={streaming}
        onClick={() => props.action && trigger(props.label, undefined, props.action)}
        style={{
          cursor: streaming ? "default" : "pointer",
          fontSize: 12.5,
          fontWeight: 600,
          padding: "6px 11px",
          borderRadius: 999,
          border: `1px solid ${on ? "rgba(61,220,151,0.55)" : C.line}`,
          background: on ? C.accentDim : "rgba(255,255,255,0.03)",
          color: on ? C.accent : C.faint,
          textDecoration: on ? "none" : "line-through",
          transition: "all .12s ease",
          whiteSpace: "nowrap",
        }}
      >
        {props.label}
      </button>
    );
  },
});

const Button = defineComponent({
  name: "Button",
  description: "A button that runs an action such as @Set.",
  props: z.object({
    label: z.string(),
    action: action().optional(),
    variant: z.enum(["primary", "ghost"]).optional(),
  }),
  component: ({ props }) => {
    const trigger = useTriggerAction();
    const streaming = useIsStreaming();
    const primary = (props.variant ?? "ghost") === "primary";
    return (
      <button
        type="button"
        disabled={streaming}
        onClick={() => props.action && trigger(props.label, undefined, props.action)}
        style={{
          cursor: streaming ? "default" : "pointer",
          fontSize: 13,
          fontWeight: 650,
          padding: "9px 14px",
          borderRadius: 10,
          border: `1px solid ${primary ? "transparent" : C.line}`,
          background: primary ? C.accent : "rgba(255,255,255,0.04)",
          color: primary ? "#07110C" : C.ink,
        }}
      >
        {props.label}
      </button>
    );
  },
});

/* ---------- bill pieces ---------- */
const ItemRow = defineComponent({
  name: "ItemRow",
  description: "One bill line: the item, its price, and the person chips for who shared it.",
  props: z.object({
    name: z.string(),
    price: z.number(),
    chips: children,
  }),
  component: ({ props, renderNode }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 9, padding: "12px 0", borderBottom: `1px solid ${C.line}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
        <div style={{ fontSize: 14, color: C.ink, fontWeight: 500 }}>{props.name}</div>
        <span style={{ fontSize: 13, color: C.muted, fontVariantNumeric: "tabular-nums" }}>{money(props.price)}</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{renderNode(props.chips)}</div>
    </div>
  ),
});

/** Deterministic split maths: every item is divided between the people who shared it. */
function computeSplit(people: string[], items: { name: string; price: number }[], skip: string[]) {
  const totals: Record<string, number> = {};
  const counts: Record<string, number> = {};
  people.forEach((p) => {
    totals[p] = 0;
    counts[p] = 0;
  });
  (items || []).forEach((it) => {
    const sharers = people.filter((p) => !(skip || []).includes(`${it.name}|${p}`));
    const list = sharers.length ? sharers : [people[0]];
    const each = Number(it.price || 0) / list.length;
    list.forEach((p) => {
      totals[p] = (totals[p] || 0) + each;
      counts[p] = (counts[p] || 0) + 1;
    });
  });
  return { totals, counts };
}

const Totals = defineComponent({
  name: "Totals",
  description:
    "The per-person split. Pass the same items and the same $skip the chips write to; it computes every amount itself.",
  props: z.object({
    people: z.array(z.string()),
    items: z.array(z.object({ name: z.string(), price: z.number() })),
    skip: z.array(z.string()),
    payer: z.string().optional(),
  }),
  component: ({ props }) => {
    const people = props.people || [];
    const { totals, counts } = computeSplit(people, props.items || [], props.skip || []);
    const grand = Object.values(totals).reduce((a, b) => a + b, 0);
    const payer = props.payer;
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {people.map((p) => {
          const amt = totals[p] || 0;
          const isPayer = payer === p;
          return (
            <div
              key={p}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "10px 12px",
                borderRadius: 12,
                background: isPayer ? C.accentDim : "rgba(255,255,255,0.03)",
                border: `1px solid ${isPayer ? "rgba(61,220,151,0.3)" : C.line}`,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: C.ink }}>
                  {p}
                  {isPayer ? <span style={{ color: C.accent, fontWeight: 600 }}> · paid</span> : null}
                </div>
                <div style={{ fontSize: 11.5, color: C.faint }}>
                  {counts[p] || 0} of {(props.items || []).length} {(props.items || []).length === 1 ? "item" : "items"}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 600, color: isPayer ? C.accent : C.ink, fontVariantNumeric: "tabular-nums" }}>{money(amt)}</span>
                {!isPayer && payer ? (
                  <div style={{ fontSize: 11, color: C.faint }}>to {payer}</div>
                ) : null}
              </div>
            </div>
          );
        })}
        <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 4 }}>
          <span style={{ fontSize: 10.5, letterSpacing: "0.09em", textTransform: "uppercase", color: C.faint, fontWeight: 600 }}>Total accounted</span>
          <span style={{ fontSize: 13, color: C.muted, fontVariantNumeric: "tabular-nums" }}>{money(grand)}</span>
        </div>
      </div>
    );
  },
});

const includes = defineFunction({
  name: "Includes",
  description: "True when the list holds that value.",
  params: z.object({ list: z.array(z.string()), value: z.string() }),
  returns: z.boolean(),
  fn: ({ list, value }) => (list || []).includes(value),
});

const shares = defineFunction({
  name: "Shares",
  description: "True when the person shares the item, meaning their key is not in the skip list.",
  params: z.object({ list: z.array(z.string()), value: z.string() }),
  returns: z.boolean(),
  fn: ({ list, value }) => !(list || []).includes(value),
});

const toggle = defineFunction({
  name: "Toggle",
  description: "The list with that value added, or removed when it is already there.",
  params: z.object({ list: z.array(z.string()), value: z.string() }),
  returns: z.array(z.string()),
  fn: ({ list, value }) => {
    const l = list || [];
    return l.includes(value) ? l.filter((x) => x !== value) : [...l, value];
  },
});

export const library = createLibrary({
  root: "Col",
  functions: [includes, shares, toggle],
  components: [Col, Row, Card, Divider, Title, Text, Caption, Badge, Money, Stat, Chip, Button, ItemRow, Totals],
  componentGroups: [
    { name: "Layout", components: ["Col", "Row", "Card", "Divider"] },
    { name: "Text", components: ["Title", "Text", "Caption", "Badge", "Money", "Stat"] },
    { name: "Interaction", components: ["Chip", "Button"] },
    { name: "Bill", components: ["ItemRow", "Totals"] },
  ],
});
