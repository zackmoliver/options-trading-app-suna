"use client";

import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

type AppInfo = { name: string; version: string; os: string; arch: string };

export default function DebugPanel() {
  const [name, setName] = useState("Zack");
  const [result, setResult] = useState<string>("");
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [tick, setTick] = useState<number | null>(null);

  useEffect(() => {
    // subscribe to backend "tick" events
    let unlisten: (() => void) | undefined;

    listen<{ ts_ms: number }>("tick", (e) => {
      setTick(e.payload.ts_ms);
    }).then((off) => (unlisten = off));

    return () => { if (unlisten) unlisten(); };
  }, []);

  const doPing = async () => setResult(await invoke<string>("ping"));
  const doGreet = async () => setResult(await invoke<string>("greet", { name }));
  const doAdd = async () =>
    setResult(String(await invoke<number>("add", { a: 2, b: 3 })));
  const loadInfo = async () => setInfo(await invoke<AppInfo>("app_info"));

  return (
    <div className="mt-4 rounded-lg border p-3 space-y-3">
      <div className="font-medium">Debug Panel</div>

      <div className="flex flex-wrap items-center gap-2">
        <button className="px-3 py-1 rounded border" onClick={doPing}>Ping</button>
        <input
          className="px-2 py-1 rounded border"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="px-3 py-1 rounded border" onClick={doGreet}>Greet</button>
        <button className="px-3 py-1 rounded border" onClick={doAdd}>Add 2+3</button>
        <button className="px-3 py-1 rounded border" onClick={loadInfo}>App Info</button>
      </div>

      <div className="text-sm text-muted-foreground">
        <div>Result: <span className="text-foreground">{result}</span></div>
        <div>Tick (ms): <span className="text-foreground">{tick ?? "—"}</span></div>
        {info && (
          <div className="mt-1">
            App: <span className="text-foreground">{info.name} {info.version}</span> ·{" "}
            {info.os}/{info.arch}
          </div>
        )}
      </div>
    </div>
  );
}
