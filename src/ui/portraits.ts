import type { Speaker } from '@/story/story';

/**
 * Line-lit busts for the dialogue scenes: a dark shape, one hard rim light and
 * one identifying detail each. Hand-written vector art, original to this game.
 */
const defs = (id: string, rim: string, cloth: string) => `
  <defs>
    <linearGradient id="c-${id}" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${cloth}"/><stop offset="1" stop-color="#05080d"/>
    </linearGradient>
    <linearGradient id="s-${id}" x1="1" y1="0" x2="0" y2=".4">
      <stop offset="0" stop-color="${rim}"/><stop offset=".55" stop-color="#4a4442"/><stop offset="1" stop-color="#17161a"/>
    </linearGradient>
  </defs>`;

const frame = (id: string, rim: string, cloth: string, body: string) =>
  `<svg viewBox="0 0 240 300" aria-hidden="true" focusable="false">${defs(id, rim, cloth)}${body}</svg>`;

const shoulders = (id: string, rim: string, w = 100) => `
  <path d="M${120 - w} 300 Q${124 - w} 226 ${98 - w * 0.12} 208 L120 220 L${142 + w * 0.12} 208 Q${116 + w} 226 ${120 + w} 300Z" fill="url(#c-${id})"/>
  <path d="M${142 + w * 0.12} 208 Q${116 + w} 226 ${120 + w} 300" fill="none" stroke="${rim}" stroke-width="2.5" opacity=".75"/>`;

const ART: Record<Exclude<Speaker, 'narrator'>, string> = {
  wren: frame(
    'wren',
    '#9db2cd',
    '#26323f',
    `
    ${shoulders('wren', '#9db2cd', 104)}
    <path d="M84 214 Q122 246 162 206 L170 226 Q124 268 74 232Z" fill="#e8b23a"/>
    <path d="M84 226 Q60 252 18 246 Q40 262 70 258 Q44 282 22 284 Q66 292 104 246Z" fill="#c98f22"/>
    <path d="M112 66 Q160 62 166 116 Q168 160 142 192 Q122 210 100 190 Q80 164 80 122 Q82 74 112 66Z" fill="#151d27"/>
    <path d="M112 66 Q74 40 14 58 Q58 62 86 92Z" fill="#1c2632"/>
    <path d="M112 66 Q74 40 14 58" fill="none" stroke="#9db2cd" stroke-width="2"/>
    <path d="M144 98 L232 142 L148 152 Q136 124 144 98Z" fill="#5d6b7d"/>
    <path d="M144 98 L232 142 L156 130Z" fill="#8c9bb0"/>
    <circle cx="136" cy="116" r="15" fill="#0a0f16"/><circle cx="136" cy="116" r="11" fill="#ffc34a"/>
    <circle cx="140" cy="112" r="3.4" fill="#fff3cf"/>
    <path d="M112 66 Q160 62 166 100" fill="none" stroke="#9db2cd" stroke-width="2.5"/>`,
  ),
  odile: frame(
    'odile',
    '#e9d2ae',
    '#4a3b3f',
    `
    ${shoulders('odile', '#e9d2ae', 88)}
    <path d="M98 192 h44 v26 q-22 16 -44 0Z" fill="url(#s-odile)"/>
    <path d="M82 122 Q80 72 122 70 Q164 72 162 124 Q160 172 124 196 Q86 172 82 122Z" fill="url(#s-odile)"/>
    <path d="M74 130 Q62 62 122 48 Q182 58 172 128 Q164 92 136 86 Q104 92 84 104Z" fill="#8f8b8c"/>
    <path d="M122 48 Q182 58 172 128" fill="none" stroke="#fff0d6" stroke-width="2.5"/>
    <circle cx="104" cy="50" r="19" fill="#7a7678"/>
    <path d="M70 124 Q66 40 122 36 Q182 42 176 124" fill="none" stroke="#2c2f36" stroke-width="8"/>
    <rect x="160" y="110" width="22" height="42" rx="10" fill="#2c2f36" stroke="#e9d2ae" stroke-width="2"/>
    <path d="M168 150 Q168 182 138 180" fill="none" stroke="#2c2f36" stroke-width="4"/><circle cx="136" cy="180" r="6" fill="#2c2f36"/>
    <circle cx="106" cy="128" r="13" fill="none" stroke="#d8c8a8" stroke-width="2.4"/><circle cx="142" cy="128" r="13" fill="none" stroke="#d8c8a8" stroke-width="2.4"/>
    <path d="M119 128h10M100 128h10M136 128h10" stroke="#241d1d" stroke-width="3"/><path d="M112 162 q10 5 18 -1" stroke="#241d1d" stroke-width="3" fill="none"/>`,
  ),
  teague: frame(
    'teague',
    '#c9b698',
    '#4b463e',
    `
    ${shoulders('teague', '#c9b698', 108)}
    <path d="M96 214 L120 250 L144 214 L156 300 H88Z" fill="#1a1a1e"/><path d="M116 236h9l5 64h-19Z" fill="#6d2a25"/>
    <path d="M98 190 h46 v26 q-24 18 -46 0Z" fill="url(#s-teague)"/>
    <path d="M80 108 H164 Q168 160 146 188 Q124 204 98 188 Q78 160 80 108Z" fill="url(#s-teague)"/>
    <path d="M82 150 Q88 196 122 200 Q158 194 163 146 Q150 164 122 162 Q94 164 82 150Z" fill="#3a332f"/>
    <path d="M42 106 Q120 84 206 104 Q204 116 164 118 Q120 110 80 120 Q46 118 42 106Z" fill="#2b2927"/>
    <path d="M76 100 Q78 46 104 48 Q122 56 142 46 Q170 48 170 98 Q122 88 76 100Z" fill="#35322f"/>
    <path d="M142 46 Q170 48 170 98 L206 104" fill="none" stroke="#c9b698" stroke-width="2.5"/>
    <path d="M98 128h14M132 128h14" stroke="#1b1716" stroke-width="4"/>`,
  ),
  pell: frame(
    'pell',
    '#d9c0ad',
    '#5b3437',
    `
    ${shoulders('pell', '#d9c0ad', 80)}
    <path d="M102 188 h36 v28 q-18 14 -36 0Z" fill="url(#s-pell)"/>
    <path d="M86 122 Q86 76 122 74 Q158 78 158 124 Q156 168 124 192 Q90 168 86 122Z" fill="url(#s-pell)"/>
    <path d="M72 164 Q62 58 126 54 Q186 62 168 150 Q164 128 154 106 Q120 108 100 92 Q92 118 88 170Z" fill="#241a1c"/>
    <path d="M126 54 Q186 62 168 150" fill="none" stroke="#b08a76" stroke-width="2.5"/>
    <path d="M102 128h14M132 128h14" stroke="#1b1213" stroke-width="4"/><path d="M114 162h18" stroke="#1b1213" stroke-width="3"/>`,
  ),
  krail: frame(
    'krail',
    '#b8c0ce',
    '#454a55',
    `
    ${shoulders('krail', '#b8c0ce', 118)}
    <path d="M24 236 L84 210 L78 262 L16 280Z" fill="#565c68"/><path d="M216 236 L156 210 L162 262 L224 280Z" fill="#6d7482" stroke="#b8c0ce" stroke-width="2"/>
    <path d="M70 76 Q122 52 174 76 V176 L150 212 H96 L70 176Z" fill="#3b404a"/>
    <path d="M122 64 Q154 64 174 76 V176 L150 212" fill="none" stroke="#b8c0ce" stroke-width="3"/>
    <path d="M80 116 H166 V134 H80Z" fill="#07080a"/><rect x="96" y="121" width="14" height="7" fill="#ff5a44"/><rect x="136" y="121" width="14" height="7" fill="#ff5a44"/>
    <path d="M100 164v28M112 164v32M124 164v34M136 164v32M148 164v28" stroke="#14161a" stroke-width="4"/>`,
  ),
  encore: frame(
    'encore',
    '#e6b076',
    '#5d1522',
    `
    ${shoulders('encore', '#e6b076', 96)}
    <path d="M74 224 Q92 198 122 214 Q152 198 172 224 Q160 242 122 230 Q88 244 74 224Z" fill="#cfc4b4"/>
    <path d="M82 118 Q82 66 122 64 Q164 66 162 120 Q160 178 122 204 Q84 178 82 118Z" fill="#ece6da"/>
    <path d="M122 64 Q82 66 82 118 Q84 178 122 204Z" fill="#8f8478"/>
    <path d="M94 124 q12 -14 24 0 q-12 8 -24 0ZM130 124 q12 -14 24 0 q-12 8 -24 0Z" fill="#14090c"/>
    <path d="M98 160 Q124 188 152 156 Q124 168 98 160Z" fill="#8c1f2a"/>
    <path d="M142 134 v34" stroke="#8c1f2a" stroke-width="3"/>
    <path d="M76 92 Q82 36 124 38 Q170 40 168 92 Q124 68 76 92Z" fill="#1a070c"/><path d="M124 38 Q170 40 168 92" fill="none" stroke="#e6b076" stroke-width="2.5"/>`,
  ),
  conductor: frame(
    'conductor',
    '#e3cb94',
    '#3d352a',
    `
    ${shoulders('conductor', '#e3cb94', 100)}
    <path d="M78 216 L98 166 L122 218 L146 166 L170 216 L150 260 H94Z" fill="#1c1813"/>
    <path d="M146 166 L170 216" stroke="#e3cb94" stroke-width="2.5"/>
    <path d="M84 116 Q84 66 122 64 Q162 66 160 118 Q158 170 124 194 Q88 170 84 116Z" fill="url(#s-conductor)"/>
    <path d="M122 64 Q84 66 84 116 Q88 170 124 194 Q104 158 112 128 Q100 96 122 64Z" fill="#5d2b22"/>
    <path d="M96 104 q8 12 2 24 q8 12 4 26" stroke="#8a4632" stroke-width="3" fill="none"/>
    <path d="M78 108 L20 66 Q2 116 24 160 L78 134Z" fill="#8f6c28"/><ellipse cx="22" cy="113" rx="12" ry="47" fill="#2a2010" stroke="#d9b25a" stroke-width="3"/>
    <path d="M164 108 L222 66 Q240 116 218 160 L164 134Z" fill="#b48a35"/><ellipse cx="220" cy="113" rx="12" ry="47" fill="#2a2010" stroke="#f0cf80" stroke-width="3"/>
    <path d="M80 92 Q84 42 124 44 Q164 46 164 92 Q124 70 80 92Z" fill="#2a251e"/>
    <circle cx="104" cy="124" r="5" fill="#ff5a44"/><path d="M130 124h16" stroke="#1b1512" stroke-width="4"/><path d="M112 164h20" stroke="#1b1512" stroke-width="3"/>`,
  ),
};

export function portrait(who: Speaker): string {
  return who === 'narrator' ? '' : ART[who];
}

/** In-game lines name the speaker in plain text; find the matching face. */
export function portraitByName(name: string): string {
  const key = (
    {
      'The Predator': 'wren',
      Odile: 'odile',
      Teague: 'teague',
      'Warden Krail': 'krail',
      'Mister Encore': 'encore',
      'The Conductor': 'conductor',
    } as Record<string, Exclude<Speaker, 'narrator'> | undefined>
  )[name];
  return key ? ART[key] : '';
}
