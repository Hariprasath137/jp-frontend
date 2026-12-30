// src/components/BikeLoader.tsx
import { useId } from "react";
import { createPortal } from "react-dom";
import { cn } from "../lib/utils";

interface BikeLoaderProps {
  label?: string;
  variant?: "fullscreen" | "inline" | "compact";
  hidden?: boolean;
  className?: string;
}

export default function BikeLoader({
  label = "Loading...",
  variant = "fullscreen",
  hidden = false,
  className,
}: BikeLoaderProps) {
  const uid = useId().replace(/:/g, "");
  const shadeId = `blShade-${uid}`;
  const chromeId = `blChrome-${uid}`;
  const lensId = `blLens-${uid}`;
  const beamId = `blBeam-${uid}`;
  const wheelId = `blWheel-${uid}`;

  const loaderEl = (
    <div
      className={cn(
        "bike-loader",
        variant === "fullscreen"
          ? "bike-loader-fullscreen"
          : variant === "compact"
          ? "bike-loader-compact"
          : "bike-loader-inline",
        hidden && "hide",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <svg viewBox="0 -60 480 380" aria-hidden="true">
        <defs>
          <linearGradient id={shadeId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".35" />
            <stop offset=".4" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity=".35" />
          </linearGradient>
          <linearGradient id={chromeId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".42" stopColor="#b9c6e2" />
            <stop offset=".55" stopColor="#62719a" />
            <stop offset="1" stopColor="#dfe7fa" />
          </linearGradient>
          <linearGradient id={lensId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffb25e" />
            <stop offset=".5" stopColor="#f0498a" />
            <stop offset="1" stopColor="#5b35c9" />
          </linearGradient>
          <linearGradient id={beamId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffe9a8" stopOpacity=".6" />
            <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
          </linearGradient>
          <g id={wheelId}>
            <circle r="42" fill="none" stroke="#050a18" strokeWidth="10" />
            <circle r="47" fill="none" stroke="#6b80b8" strokeWidth="1.5" />
            <circle
              r="43"
              fill="none"
              stroke="#2c3b68"
              strokeWidth="1.5"
              strokeDasharray="6 5"
            />
            <circle r="36" fill="none" stroke="#d5def2" strokeWidth="3.5" />
            <path
              d="M9.0 0.0L34.7 -15.5M8.5 3.1L27.3 26.4M6.9 5.8L36.5 10.4M4.5 7.8L3.9 37.8M1.6 8.9L21.3 31.5M-1.6 8.9L-21.3 31.5M-4.5 7.8L-3.9 37.8M-6.9 5.8L-36.5 10.4M-8.5 3.1L-27.3 26.4M-9.0 0.0L-34.7 -15.5M-8.5 -3.1L-37.9 2.7M-6.9 -5.8L-16.6 -34.2M-4.5 -7.8L-30.8 -22.3M-1.6 -8.9L9.2 -36.9M1.6 -8.9L-9.2 -36.9M4.5 -7.8L30.8 -22.3M6.9 -5.8L16.6 -34.2M8.5 -3.1L37.9 2.7"
              stroke="#aebbdc"
              strokeWidth="1.3"
            />
            <circle r="12" fill="#8f9dc0" />
            <circle r="12" fill="none" stroke="#e6ecfb" strokeWidth="2" />
            <circle r="4" fill="#27345c" />
          </g>
        </defs>

        {/* small stars */}
        <g fill="#cfdcff">
          <circle className="bl-star" cx="70" cy="6" r="1.8" />
          <circle className="bl-star b" cx="138" cy="-36" r="1.5" />
          <circle className="bl-star b" cx="372" cy="-18" r="1.9" />
          <circle className="bl-star" cx="430" cy="52" r="1.5" />
        </g>

        {/* music notes */}
        <g fill="var(--accent)" stroke="var(--accent)" strokeLinecap="round">
          <g className="bl-note">
            <path d="M182 0V-20L198 -24V-4" fill="none" strokeWidth="3.5" />
            <ellipse cx="178" cy="0" rx="5" ry="4" />
            <ellipse cx="194" cy="-4" rx="5" ry="4" />
          </g>
          <g className="bl-note b">
            <path d="M160 30V10Q170 12 170 20" fill="none" strokeWidth="3.5" />
            <ellipse cx="156" cy="30" rx="5" ry="4" />
          </g>
        </g>

        {/* wind */}
        <g stroke="var(--road)" strokeWidth="4" strokeLinecap="round">
          <path className="bl-wind" d="M24 112H66" />
          <path className="bl-wind b" d="M8 168H52" />
          <path className="bl-wind c" d="M18 222H50" />
        </g>

        {/* road */}
        <path d="M20 288H460" stroke="var(--road)" strokeWidth="4" strokeLinecap="round" />
        <svg x="20" y="296" width="440" height="14">
          <path
            className="bl-road"
            d="M0 7H560"
            stroke="#a9c1ff"
            strokeWidth="5"
            strokeDasharray="44 36"
          />
        </svg>

        {/* wheels */}
        <g transform="translate(120 238)">
          <g className="bl-wheel">
            <use href={`#${wheelId}`} />
          </g>
        </g>
        <g transform="translate(352 238)">
          <g className="bl-wheel">
            <use href={`#${wheelId}`} />
          </g>
        </g>

        <g className="bl-body" strokeLinecap="round" strokeLinejoin="round">
          <path d="M340 130L478 104V182L340 150Z" fill={`url(#${beamId})`} />
          {/* fenders */}
          <path
            d="M173 222A56 56 0 0 0 66 224"
            fill="none"
            stroke="var(--bike)"
            strokeWidth="8"
          />
          <path
            d="M170 214A56 56 0 0 0 71 212"
            fill="none"
            stroke="#fff"
            strokeWidth="1.8"
            opacity=".5"
          />
          <path
            d="M304 210A55 55 0 0 1 402 214"
            fill="none"
            stroke="var(--bike)"
            strokeWidth="7"
          />
          <path
            d="M310 200A55 55 0 0 1 392 200"
            fill="none"
            stroke="#fff"
            strokeWidth="1.8"
            opacity=".5"
          />
          <path
            d="M352 238L330 196M352 238L372 188"
            stroke="#aebbdc"
            strokeWidth="2.5"
          />
          {/* tail lamp */}
          <path d="M76 190L92 178" stroke="#aebbdc" strokeWidth="4" />
          <rect
            x="62"
            y="184"
            width="17"
            height="13"
            rx="4"
            fill="#ff4d4d"
            stroke="#e6ecfb"
            strokeWidth="2"
          />
          {/* frame */}
          <path
            d="M302 142L276 238L200 252L176 200L146 166H250"
            fill="none"
            stroke="#1b2850"
            strokeWidth="8"
          />
          <path d="M192 236L120 238" stroke="#33457c" strokeWidth="9" />
          {/* rear shock */}
          <path d="M142 168L122 234" stroke="#e6ecfb" strokeWidth="4" />
          <path
            d="M140 176L127 218"
            stroke="#c3cee8"
            strokeWidth="12"
            strokeDasharray="3 4"
            strokeLinecap="butt"
          />
          {/* fork */}
          <path d="M306 128L352 238" stroke="#33457c" strokeWidth="11" />
          <path d="M328 181L352 238" stroke="#d5def2" strokeWidth="8" />
          <circle cx="352" cy="238" r="5" fill="#27345c" />
          {/* engine */}
          <path d="M232 166L272 160L280 204L238 212Z" fill="#7f8db3" />
          <path
            d="M228 172L276 165M229 180L278 173M231 188L279 181M233 196L281 189M235 204L282 197"
            stroke="#dfe7fa"
            strokeWidth="3.5"
          />
          <rect
            x="198"
            y="204"
            width="84"
            height="44"
            rx="17"
            fill={`url(#${chromeId})`}
          />
          <circle
            cx="256"
            cy="226"
            r="15"
            fill="#9aa8cb"
            stroke="#eef2fc"
            strokeWidth="2.5"
          />
          <circle cx="256" cy="226" r="6" fill="#33457c" />
          {/* carburettor + side panel */}
          <rect x="212" y="178" width="20" height="16" rx="4" fill="#52628f" />
          <path
            d="M160 172H216L208 200Q204 208 194 207L180 205Q172 203 169 195Z"
            fill="var(--bike)"
          />
          <path
            d="M160 172H216L208 200Q204 208 194 207L180 205Q172 203 169 195Z"
            fill={`url(#${shadeId})`}
          />
          <path d="M176 184H204" stroke="var(--stripe)" strokeWidth="4" />
          {/* exhaust */}
          <path
            d="M281 190Q304 206 288 236Q280 254 256 256"
            fill="none"
            stroke="#c3cee8"
            strokeWidth="9"
          />
          <path
            d="M262 249L262 262L190 267L62 254Q56 249 62 244L190 247Z"
            fill={`url(#${chromeId})`}
          />
          <path d="M62 249H48" stroke="#8f9dc0" strokeWidth="6" />
          {/* seat */}
          <path d="M106 150Q92 146 88 160" fill="none" stroke="#d5def2" strokeWidth="4" />
          <path
            d="M106 152Q104 138 120 138L206 144Q222 146 224 160L218 174H128Q110 172 106 152Z"
            fill="#b9743f"
          />
          <path
            d="M106 152Q104 138 120 138L206 144Q222 146 224 160L218 174H128Q110 172 106 152Z"
            fill={`url(#${shadeId})`}
            opacity=".7"
          />
          <path
            d="M109 162Q116 169 130 169H219"
            fill="none"
            stroke="#e6ecfb"
            strokeWidth="2.5"
          />
          {/* tank */}
          <path
            d="M210 164Q210 132 248 125Q292 120 306 142Q306 158 290 165L220 172Q211 172 210 164Z"
            fill="var(--bike)"
          />
          <path
            d="M210 164Q210 132 248 125Q292 120 306 142Q306 158 290 165L220 172Q211 172 210 164Z"
            fill={`url(#${shadeId})`}
          />
          <path
            d="M222 160Q250 142 303 145"
            fill="none"
            stroke="var(--stripe)"
            strokeWidth="6"
          />
          <path
            d="M224 167Q252 151 302 153"
            fill="none"
            stroke="var(--stripe)"
            strokeWidth="2"
          />
          <rect
            x="258"
            y="118"
            width="16"
            height="7"
            rx="3"
            fill={`url(#${chromeId})`}
          />
          {/* headlight + meter + indicator */}
          <path
            d="M312 122Q326 118 336 121V159Q322 162 312 154Q304 138 312 122Z"
            fill="var(--bike)"
          />
          <path
            d="M312 122Q326 118 336 121V159Q322 162 312 154Q304 138 312 122Z"
            fill={`url(#${shadeId})`}
          />
          <ellipse
            cx="337"
            cy="140"
            rx="8"
            ry="20.5"
            fill="#fff3c9"
            stroke="#e6ecfb"
            strokeWidth="4"
          />
          <circle cx="318" cy="112" r="9" fill="#0a1128" stroke="#e6ecfb" strokeWidth="3" />
          <circle cx="316" cy="170" r="6" fill="#ff9f2e" stroke="#e6ecfb" strokeWidth="2" />
          {/* handlebar + mirror */}
          <path
            d="M306 124Q308 98 292 94L276 97"
            fill="none"
            stroke="#d5def2"
            strokeWidth="5"
          />
          <path d="M300 97L316 70" stroke="#d5def2" strokeWidth="3" />
          <ellipse
            cx="319"
            cy="62"
            rx="8"
            ry="11"
            fill="#27345c"
            stroke="#e6ecfb"
            strokeWidth="3"
          />

          {/* monkey: tail */}
          <path
            className="bl-tail"
            d="M148 146C100 152 74 120 86 88C94 66 124 70 121 90C118 103 104 99 106 89"
            fill="none"
            stroke="var(--fur)"
            strokeWidth="10"
          />
          {/* monkey: jeans + sneaker */}
          <path
            d="M138 142Q160 128 188 134L246 144Q264 154 256 172L240 222L216 218L226 176L166 170Q134 166 138 142Z"
            fill="var(--jeans)"
          />
          <path
            d="M138 142Q160 128 188 134L246 144Q264 154 256 172L240 222L216 218L226 176L166 170Q134 166 138 142Z"
            fill={`url(#${shadeId})`}
            opacity=".7"
          />
          <path d="M216 211L242 216L240 226L214 222Z" fill="#a9c1ff" />
          <path
            d="M212 222L240 226L262 238Q270 244 264 249H212Q207 236 212 222Z"
            fill="#fff"
          />
          <path d="M208 249H266" stroke="var(--bike)" strokeWidth="5" />
          <path d="M234 230L242 238M242 230L249 238" stroke="#7f8db3" strokeWidth="2" />
          {/* monkey: hoodie */}
          <path
            d="M136 148C140 104 168 62 206 48Q236 44 244 70C244 102 224 126 216 150Q176 158 136 148Z"
            fill="var(--rider)"
          />
          <path
            d="M136 148C140 104 168 62 206 48Q236 44 244 70C244 102 224 126 216 150Q176 158 136 148Z"
            fill={`url(#${shadeId})`}
            opacity=".75"
          />
          <path
            d="M137 141Q176 151 219 143L215 154Q176 161 135 151Z"
            fill="var(--accent)"
          />
          <path
            d="M178 66C170 48 188 34 210 40L246 58Q244 72 226 72Q200 76 178 66Z"
            fill="var(--rider)"
          />
          <path
            d="M178 66C170 48 188 34 210 40L246 58Q244 72 226 72Q200 76 178 66Z"
            fill="#000"
            opacity=".14"
          />
          {/* monkey: arm + hand */}
          <path
            d="M194 82Q208 66 224 80L246 102L280 90L286 107L248 124Q238 126 230 120L200 98Q190 92 194 82Z"
            fill="var(--rider)"
          />
          <path
            d="M194 82Q208 66 224 80L246 102L280 90L286 107L248 124Q238 126 230 120L200 98Q190 92 194 82Z"
            fill={`url(#${shadeId})`}
            opacity=".75"
          />
          <path d="M274 92L282 89L288 106L280 110Z" fill="var(--accent)" />
          <path d="M284 89Q298 84 302 93Q304 104 294 107L287 107Z" fill="var(--fur)" />
          {/* monkey: head */}
          <g className="bl-head">
            <g transform="translate(236 14) scale(1.2)">
              <circle cx="-31" cy="3" r="14" fill="var(--fur)" />
              <circle cx="-32" cy="3" r="8" fill="var(--skin)" />
              <path
                d="M-35 2C-36 -24 -18 -36 2 -36C22 -36 36 -22 36 0C36 24 20 35 0 35C-22 35 -35 22 -35 2Z"
                fill="var(--fur)"
              />
              <path
                d="M1 -10Q8 -24 20 -16Q32 -20 36 -7Q38 2 36 7Q47 13 43 25Q35 37 18 34Q1 31 3 15Q-5 3 1 -10Z"
                fill="var(--skin)"
              />
              <path d="M24 11V12.5M31 11V12.5" stroke="#6d3d2b" strokeWidth="3" />
              <path
                d="M13 22Q25 31 37 20"
                fill="none"
                stroke="#6d3d2b"
                strokeWidth="2.6"
              />
              {/* shades */}
              <path d="M-14 -7L2 -9" stroke="#0a1128" strokeWidth="4" />
              <path
                d="M0 -12H22L20 2Q11 8 4 2Z"
                fill={`url(#${lensId})`}
                stroke="#0a1128"
                strokeWidth="3"
              />
              <path
                d="M27 -12H42L40 1Q33 6 28 1Z"
                fill={`url(#${lensId})`}
                stroke="#0a1128"
                strokeWidth="3"
              />
              <path d="M22 -9H27" stroke="#0a1128" strokeWidth="3" />
              <path
                d="M5 -8L9 -8M31 -8H34"
                stroke="#fff"
                strokeWidth="2.2"
                opacity=".9"
              />
              {/* headphones */}
              <path
                d="M-15 -6C-18 -32 -4 -42 10 -40C20 -39 27 -33 30 -25"
                fill="none"
                stroke="#eef3ff"
                strokeWidth="7"
              />
              <path
                d="M-10 -28C-5 -38 2 -40 10 -40"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
              />
              <rect x="-28" y="-12" width="24" height="33" rx="11" fill="#eef3ff" />
              <rect x="-24" y="-7" width="16" height="23" rx="8" fill="var(--accent)" />
              <circle cx="-16" cy="4.5" r="4" fill="#0a1128" />
            </g>
          </g>
        </g>
      </svg>
      <span>{label}</span>
    </div>
  );

  if (variant === "fullscreen" && typeof document !== "undefined") {
    return createPortal(loaderEl, document.body);
  }
  return loaderEl;
}
