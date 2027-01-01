import { readFile } from "fs/promises";
import { join } from "path";
import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { EVENT } from "@/lib/event";
import { findByToken } from "@/lib/ticket";

const CREAM = "#F0EDE6";
const BLUE = "#143AAB";
const RED = "#E22B1E";
const LINE = "3px solid black";

const root = process.cwd();
const assets = Promise.all([
  readFile(join(root, "assets/fonts", "anton-latin-400-normal.woff")),
  readFile(join(root, "assets/fonts", "space-grotesk-latin-400-normal.woff")),
  readFile(join(root, "assets/fonts", "space-grotesk-latin-700-normal.woff")),
  readFile(join(root, "public", "logo.png")),
]);

/** A positioned rectangle. Edges are given as left, top, right, bottom. */
function Box({ at: [l, t, r, b], style, children }: {
  at: [number, number, number, number];
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  return (
    <div style={{ position: "absolute", display: "flex", left: l, top: t, width: r - l, height: b - t, ...style }}>
      {children}
    </div>
  );
}

function Detail({ label, value, width }: { label: string; value: string; width: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width, paddingRight: 20 }}>
      <div style={{ fontSize: 24 }}>{label}</div>
      <div style={{ fontSize: value.length > 16 ? 28 : 36, fontWeight: 700, lineHeight: 1.1, wordBreak: "break-word" }}>{value}</div>
    </div>
  );
}

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const student = await findByToken(token);
  if (!student) return new Response("Not found", { status: 404 });

  const [anton, regular, bold, logo] = await assets;
  const qr = await QRCode.toDataURL(token, { width: 500, margin: 4, errorCorrectionLevel: "M" });
  const nameSize = student.name.length <= 20 ? 72 : student.name.length <= 36 ? 56 : 44;
  const notch = { borderRadius: 40, border: LINE, background: CREAM };

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: 1080, height: 1920, background: CREAM, fontFamily: "Grotesk", color: "black" }}>
        {/* Header */}
        <Box at={[40, 40, 560, 130]} style={{ background: BLUE, borderBottom: LINE }} />
        <Box at={[40, 130, 600, 360]} style={{ flexDirection: "column", justifyContent: "center", paddingLeft: 36 }}>
          <div style={{ fontSize: 38 }}>HIGHER SECONDARY</div>
          <div style={{ fontSize: 70, fontWeight: 700, lineHeight: 1, letterSpacing: -1 }}>STUDENTS’</div>
          <div style={{ fontSize: 70, fontWeight: 700, lineHeight: 1, letterSpacing: -1 }}>BIENNALE</div>
        </Box>
        <Box at={[560, 40, 1040, 360]} style={{ borderLeft: LINE, alignItems: "center", justifyContent: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" src={`data:image/png;base64,${logo.toString("base64")}`} style={{ height: 280, width: 288, objectFit: "contain" }} />
        </Box>
        <Box at={[40, 360, 460, 420]} style={{ background: BLUE, borderTop: LINE, borderBottom: LINE }} />
        <Box at={[460, 360, 1040, 420]} style={{ background: RED, borderTop: LINE, borderBottom: LINE }} />

        {/* Feel the Aura */}
        <Box at={[800, 420, 1040, 620]} style={{ background: RED }} />
        <Box at={[40, 620, 360, 880]} style={{ background: RED }} />
        <Box at={[40, 840, 720, 880]} style={{ background: RED }} />
        <Box at={[720, 620, 1040, 880]} style={{ background: BLUE }} />
        <Box at={[72, 424, 800, 620]} style={{ fontFamily: "Anton", fontSize: 196, lineHeight: 1, alignItems: "center" }}>FEEL THE</Box>
        <Box at={[72, 610, 720, 860]} style={{ fontFamily: "Anton", fontSize: 262, lineHeight: 1, alignItems: "center" }}>AURA</Box>
        <Box at={[750, 690, 1010, 810]} style={{ flexDirection: "column", justifyContent: "center", paddingLeft: 24, color: CREAM, transform: "rotate(-90deg)", fontWeight: 700, lineHeight: 1.05 }}>
          <div style={{ fontSize: 46 }}>SSF</div>
          <div style={{ fontSize: 30 }}>PUTHANATHANI</div>
          <div style={{ fontSize: 30 }}>DIVISION</div>
        </Box>

        {/* Student */}
        <Box at={[40, 880, 1040, 1330]} style={{ borderTop: LINE, flexDirection: "column", justifyContent: "space-between", padding: "24px 36px 34px" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: nameSize, fontWeight: 700, lineHeight: 1.05, wordBreak: "break-word" }}>{student.name}</div>
            <div style={{ fontSize: 32, lineHeight: 1.15, marginTop: 10, wordBreak: "break-word" }}>{student.school}</div>
          </div>
          <div style={{ display: "flex" }}>
            <Detail label="Class" value={student.class} width={350} />
            <Detail label="Sector" value={student.sector} width={578} />
          </div>
          <div style={{ display: "flex" }}>
            <Detail label="Time" value={EVENT.time} width={350} />
            <Detail label="Venue" value={EVENT.venue} width={578} />
          </div>
        </Box>

        {/* Stub */}
        <Box at={[40, 1330, 580, 1870]} style={{ background: "white", alignItems: "center", justifyContent: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" src={qr} width={500} height={500} />
        </Box>
        <Box at={[580, 1330, 1040, 1560]} style={{ background: RED, borderLeft: LINE, flexDirection: "column", justifyContent: "center", paddingLeft: 32 }}>
          <div style={{ fontSize: 30 }}>Entry pass</div>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.1 }}>{student.regId}</div>
        </Box>
        <Box at={[580, 1560, 1040, 1780]} style={{ borderLeft: LINE, borderTop: LINE, flexDirection: "column", justifyContent: "center", paddingLeft: 32, fontWeight: 700, lineHeight: 1.15 }}>
          <div style={{ fontSize: 31 }}>{EVENT.date}</div>
          <div style={{ fontSize: 31 }}>{EVENT.place}</div>
        </Box>
        <Box at={[580, 1780, 1040, 1870]} style={{ background: BLUE, borderLeft: LINE, borderTop: LINE }} />

        {/* Ticket outline, perforation and notches */}
        <Box at={[40, 40, 1040, 1870]} style={{ border: LINE }} />
        <Box at={[40, 1328, 1040, 1332]} style={{ borderTop: "5px dashed black" }} />
        <Box at={[2, 1292, 78, 1368]} style={notch} />
        <Box at={[1002, 1292, 1078, 1368]} style={notch} />
        <Box at={[0, 1280, 40, 1380]} style={{ background: CREAM }} />
        <Box at={[1040, 1280, 1080, 1380]} style={{ background: CREAM }} />
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      fonts: [
        { name: "Anton", data: anton, weight: 400 },
        { name: "Grotesk", data: regular, weight: 400 },
        { name: "Grotesk", data: bold, weight: 700 },
      ],
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="${student.regId}.png"`,
      },
    },
  );
}
