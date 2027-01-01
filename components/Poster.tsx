import Image from "next/image";

const BLUE = "var(--color-blue)";
const RED = "var(--color-red)";
const CREAM = "var(--color-cream)";
const sans = { fontFamily: "var(--font-sans)" };
const anton = { fontFamily: "var(--font-anton)" };

/** The printed poster, redrawn to scale. Decorative: the page has its own real heading. */
export default function Poster() {
  return (
    <div aria-hidden className="relative self-start">
      <svg viewBox="0 0 940 1250" className="block w-full">
        {/* Colour blocks */}
        <rect shapeRendering="crispEdges" y="48" width="410" height="116" fill={BLUE} />
        <rect shapeRendering="crispEdges" y="513" width="410" height="97" fill={BLUE} />
        <rect shapeRendering="crispEdges" x="410" y="513" width="482" height="97" fill={RED} />
        <rect shapeRendering="crispEdges" x="702" y="610" width="238" height="214" fill={RED} />
        <rect shapeRendering="crispEdges" y="824" width="620" height="309" fill={RED} />
        <rect shapeRendering="crispEdges" x="340" y="824" width="280" height="259" fill={CREAM} />
        <rect shapeRendering="crispEdges" x="620" y="824" width="320" height="309" fill={BLUE} />

        {/* Grid lines */}
        <path
          d="M0 48H940M0 164H410M0 294H637M0 513H940M0 610H940M620 1083H940M0 1133H940M0 1204H940M48 0V1250M410 0V294M637 294V513M892 0V1250"
          fill="none" stroke="black" strokeWidth="2" vectorEffect="non-scaling-stroke" className="[stroke-width:1px]"
        />

        {/* Words */}
        <g style={sans} fontSize="50">
          <text x="75" y="223" textLength="190" lengthAdjust="spacingAndGlyphs">HIGHER</text>
          <text x="75" y="276" textLength="308" lengthAdjust="spacingAndGlyphs">SECONDARY</text>
        </g>
        <g style={sans} fontSize="103" fontWeight="700">
          <text x="73" y="389" textLength="530" lengthAdjust="spacingAndGlyphs">STUDENTS’</text>
          <text x="73" y="489" textLength="474" lengthAdjust="spacingAndGlyphs">BIENNALE</text>
        </g>
        <g style={anton}>
          <text x="66" y="803" fontSize="201" textLength="616" lengthAdjust="spacingAndGlyphs">FEEL THE</text>
          <text x="64" y="1073" fontSize="290" textLength="540" lengthAdjust="spacingAndGlyphs">AURA</text>
        </g>
        <g style={sans} fontWeight="700" fill={CREAM} transform="translate(0 1050) rotate(-90)">
          <text x="0" y="768" fontSize="52">SSF</text>
          <text x="0" y="806" fontSize="32" textLength="204" lengthAdjust="spacingAndGlyphs">PUTHANATHANI</text>
          <text x="0" y="840" fontSize="32" textLength="122" lengthAdjust="spacingAndGlyphs">DIVISION</text>
        </g>
        <text x="66" y="1184" style={sans} fontSize="43" fontWeight="700" textLength="650" lengthAdjust="spacingAndGlyphs">
          10 JANUARY 2027 – RANDATHANI
        </text>
      </svg>
      <Image
        src="/logo.png" alt="" width={452} height={440} priority sizes="(orientation: landscape) 36vw, 48vw"
        className="absolute top-[4.9%] left-[45.4%] w-[47.9%]"
      />
    </div>
  );
}
