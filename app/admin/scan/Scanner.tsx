"use client";

import { useEffect, useRef, useState } from "react";
import QrScanner from "qr-scanner";
import type { CheckInResult } from "@/lib/checkin";
import { send } from "@/lib/post";

const SAME_PASS_MS = 3000;

export default function Scanner() {
  const video = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<CheckInResult | { status: "error"; error: string } | null>(null);

  useEffect(() => {
    let active = true;
    let busy = false;
    let last = { code: "", seen: 0 };

    async function onScan({ data: code }: QrScanner.ScanResult) {
      const now = Date.now();
      // A pass held in front of the camera counts once, until it has been away for 3 seconds.
      const repeated = code === last.code && now - last.seen < SAME_PASS_MS;
      if (repeated) last.seen = now;
      if (busy || repeated) return;
      last = { code, seen: now };
      busy = true;
      setChecking(true);
      const answer = await send("/api/staff/checkin", { token: code });
      busy = false;
      if (!active) return;
      last.seen = Date.now();
      setChecking(false);
      setResult(answer.error ? { status: "error", error: answer.error } : answer);
    }

    setCameraError("");
    const scanner = new QrScanner(video.current!, onScan, {
      preferredCamera: "environment",
      // Read the whole visible square, not only the middle of it.
      calculateScanRegion: ({ videoWidth, videoHeight }) => {
        const size = Math.min(videoWidth, videoHeight);
        const scaled = Math.min(size, 800);
        return {
          x: (videoWidth - size) / 2,
          y: (videoHeight - size) / 2,
          width: size,
          height: size,
          downScaledWidth: scaled,
          downScaledHeight: scaled,
        };
      },
      returnDetailedScanResult: true,
      maxScansPerSecond: 10,
      onDecodeError: () => {}, // no QR code in this frame
    });
    scanner.start().catch(() => {
      if (!active) return;
      setCameraError(
        window.isSecureContext
          ? "The camera could not start. Allow camera access for this site in your browser, then try again."
          : "The camera only works on a secure (https) address.",
      );
    });
    return () => {
      active = false;
      scanner.destroy();
    };
  }, [attempt]);

  return (
    <>
      <div className={`relative aspect-square w-full overflow-hidden border-b border-black bg-black ${cameraError ? "hidden" : ""}`}>
        <video ref={video} muted playsInline className="h-full w-full object-cover" />
      </div>
      {cameraError && (
        <div className="space-y-4 border-b border-black p-4">
          <p role="alert" className="alert">{cameraError}</p>
          <button onClick={() => setAttempt((n) => n + 1)} className="btn w-full">Try again</button>
        </div>
      )}
      <div role="status" className="min-h-48">
        {checking ? <p className="p-6 text-2xl font-bold">Checking...</p>
          : result ? <Result result={result} />
          : !cameraError && <p className="p-6 text-xl">Point the camera at the QR code on the pass.</p>}
      </div>
    </>
  );
}

function Result({ result }: { result: CheckInResult | { status: "error"; error: string } }) {
  const good = result.status === "ok";
  return (
    <div className={`min-h-48 border-b border-black p-6 text-white [overflow-wrap:anywhere] ${good ? "bg-green" : "bg-red"}`}>
      <p className="text-2xl font-bold">
        {result.status === "ok" && "Valid pass. Entered."}
        {result.status === "already" && `Already entered at ${result.student.enteredText}`}
        {result.status === "invalid" && "Invalid pass"}
        {result.status === "error" && result.error}
      </p>
      {"student" in result && (
        <>
          <p className="mt-3 text-4xl font-bold">{result.student.name}</p>
          <p className="mt-1 text-2xl">{result.student.regId}</p>
        </>
      )}
      {result.status === "error" && <p className="mt-3">Move the pass away for 3 seconds, then scan it again.</p>}
    </div>
  );
}
