import React, { useCallback, useEffect, useRef, useState } from "react";
import { Renderer } from "@openuidev/react-lang";
import { library } from "./lib/library";

const EXAMPLE =
  "Truffles, Indiranagar\nPaneer Tikka 280\nButter Naan 60 x 3\n2 Pepsi 90\nDal Makhani 220\nTip 100\nPaid by Umraz\nPeople: Umraz, Rahul, Dishanth";

const RAW_PROGRAM = `root = Col([i1, t], 3)
people = ["A", "B"]
items = [{name: "X", price: 100}]
$skip = []
i1 = ItemRow("X", 100, @Each(people, "p", Chip(p, @Includes($skip, "X|" + p), @Set($skip, @Toggle($skip, "X|" + p)))))
t = Totals(people, items, $skip, "A")`;

export default function App() {
  const [bill, setBill] = useState("");
  const [response, setResponse] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const autoRan = useRef(false);
  const [rawMode] = useState(() => new URLSearchParams(window.location.search).get("raw") === "1");
  const abort = useRef<AbortController | null>(null);

  const split = useCallback(async (text: string) => {
    if (!text.trim() || streaming) return;
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setStreaming(true);
    setError(null);
    setResponse("");
    setShown(true);
    try {
      const res = await fetch("/api/split", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bill: text }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) throw new Error(`Request failed (${res.status})`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setResponse(acc);
      }
    } catch (e: any) {
      if (e?.name !== "AbortError") setError(e?.message ?? "Something went wrong.");
    } finally {
      setStreaming(false);
    }
  }, [streaming]);

  const onAction = (event: any) => {
    if (event?.type === "open_url" && event?.params?.url) window.open(event.params.url, "_blank");
    if (event?.type === "continue_conversation" && event?.humanFriendlyMessage) {
      split(`${bill}\n\nNote from the user: ${event.humanFriendlyMessage}`);
    }
  };

  useEffect(() => {
    if (rawMode) {
      setResponse(RAW_PROGRAM);
      setShown(true);
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const demo = params.get("demo");
    if (demo && !autoRan.current) {
      autoRan.current = true;
      const text = demo === "1" ? EXAMPLE : demo;
      setBill(text);
      void split(text);
    }
  }, [split]);

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden>₹</span>
          <div>
            <div className="brand-name">Split Karo</div>
            <div className="brand-line">Paste the bill. Tap who shared what. Everyone pays their exact share.</div>
          </div>
        </div>
        <div className="topbar-note">built with OpenUI</div>
      </header>

      <section className="composer">
        <label className="label" htmlFor="bill">The bill</label>
        <textarea
          id="bill"
          value={bill}
          onChange={(e) => setBill(e.target.value)}
          placeholder={"Paste the bill lines, then who paid and who was there.\n\nPaneer Tikka 280\nButter Naan 60 x 3\n2 Pepsi 90\nTip 100\nPaid by Umraz\nPeople: Umraz, Rahul, Dishanth"}
          rows={Math.min(12, Math.max(4, bill.split("\n").length + 1))}
          spellCheck={false}
        />
        <div className="composer-foot">
          <button className="ghost" onClick={() => setBill(EXAMPLE)} type="button">Use an example</button>
          <button className="primary" onClick={() => split(bill)} disabled={streaming || !bill.trim()} type="button">
            {streaming ? "Splitting…" : "Split it"}
          </button>
        </div>
      </section>

      {error ? <div className="error">{error}</div> : null}

      {shown ? (
        <section className="result">
          <div className="result-head">
            <span className="dot" data-live={streaming} />
            <span>{streaming ? "Writing the split…" : "Your split"}</span>
          </div>
          <div className="canvas">
            {response ? (
              <Renderer response={response} library={library} isStreaming={streaming} onAction={onAction} />
            ) : (
              <div className="skeleton">
                <div className="sk-line w60" />
                <div className="sk-line w40" />
                <div className="sk-block" />
              </div>
            )}
          </div>
        </section>
      ) : null}

      <footer className="foot">Every amount on this page is computed from the bill and the taps, not typed by the model.</footer>
    </div>
  );
}
