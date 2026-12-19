/*
 * The points' coin, drawn so it looks the same on every phone: the 🪙
 * emoji differs from one to the next (2026-11-11, the user asked). It
 * follows Android's emoji (a round coin seen a little from above, its
 * ridged edge showing, a ring of stars round a building) with a kanji
 * twist: a kanji stamped in the middle, and dots for the stars. Picked
 * from drawings next to that emoji; a first try, an oval koban, didn't
 * look good.
 *
 * Four designs, the Coin design looks (js/config/skins.js coin, step 10.1,
 * 2026-12-18): Gold with 金 (free), Silver with 銀, Mon, an old copper coin
 * with a square hole and 漢 字 通 宝 round it, and Jade, a green disc with
 * 福 and no ridges. Each is DESIGNS[id] below.
 *
 * The kanji are Noto Serif JP Black's outlines (SIL Open Font License 1.1,
 * the font the app already uses; data/ATTRIBUTION.md), so they don't wait
 * on the font. Colours are tokens (coin.<design>.*, the same in every
 * skin), named in the drawing as CSS variables. Each coin points at its
 * design's gradients and kanji in a hidden <svg> added to the page once.
 *
 *   coin(design)         a <span class="coin">, hidden from screen readers
 *                        (the text beside it says the points); 1.25em of
 *                        its text, so each place sizes it with its font
 *                        size. design: a coin look's id; by default the
 *                        player's (<html data-coin>, app.js applyLook())
 *   withCoin(render)     a line of text with the coin where its {icon} was:
 *                        render(icon) returns the text, e.g.
 *                        withCoin((icon) => t('result.balance', { icon, n }))
 */
import { el } from './dom.js';

// Each kanji in a box 1 wide centred on 0 (its ink, not its em).
// 金 (gold).
const KIN = ''
  + 'M-0.254 -0.092H0.045L0.114 -0.179Q0.114 -0.179 0.135 -0.162Q0.156 -0.146 0.185 -0.123Q0.214 -0.1 0.238 -0.079Q0.234 -0.063 0.209 -0.063H-0.246Z'
  + 'M-0.419 0.084H0.211L0.285 -0.014Q0.285 -0.014 0.299 -0.003Q0.312 0.008 0.334 0.025Q0.355 0.041 0.378 0.06Q0.402 0.079 0.42 0.096Q0.416 0.112 0.39 0.112H-0.411Z'
  + 'M-0.471 0.44H0.24L0.322 0.334Q0.322 0.334 0.337 0.345Q0.351 0.357 0.375 0.375Q0.399 0.393 0.424 0.413Q0.45 0.434 0.47 0.452Q0.466 0.469 0.44 0.469H-0.463Z'
  + 'M-0.096 -0.087H0.058V0.449H-0.096Z'
  + 'M-0.317 0.15Q-0.241 0.176 -0.201 0.21Q-0.162 0.244 -0.15 0.279Q-0.138 0.314 -0.148 0.342Q-0.158 0.37 -0.181 0.386Q-0.205 0.402 -0.235 0.399Q-0.264 0.395 -0.294 0.364Q-0.291 0.327 -0.295 0.291Q-0.299 0.255 -0.307 0.22Q-0.315 0.185 -0.326 0.154Z'
  + 'M0.16 0.143 0.35 0.211Q0.347 0.221 0.337 0.226Q0.326 0.232 0.308 0.231Q0.263 0.28 0.211 0.326Q0.159 0.371 0.111 0.404L0.099 0.397Q0.109 0.366 0.119 0.324Q0.129 0.281 0.14 0.234Q0.151 0.187 0.16 0.143Z'
  + 'M0.047 -0.372Q0.008 -0.311 -0.052 -0.251Q-0.112 -0.19 -0.184 -0.136Q-0.257 -0.081 -0.337 -0.038Q-0.416 0.006 -0.494 0.035L-0.5 0.025Q-0.434 -0.02 -0.37 -0.081Q-0.305 -0.143 -0.25 -0.211Q-0.195 -0.279 -0.156 -0.346Q-0.118 -0.412 -0.103 -0.469L0.119 -0.41Q0.116 -0.399 0.103 -0.393Q0.091 -0.388 0.062 -0.385Q0.098 -0.338 0.15 -0.303Q0.202 -0.268 0.262 -0.243Q0.323 -0.219 0.384 -0.202Q0.446 -0.185 0.5 -0.174L0.499 -0.157Q0.466 -0.148 0.441 -0.123Q0.416 -0.099 0.4 -0.068Q0.384 -0.036 0.379 -0.006Q0.307 -0.046 0.242 -0.097Q0.176 -0.149 0.126 -0.217Q0.076 -0.285 0.047 -0.372Z';

// 銀 (silver), the same way.
const GIN = ''
  + 'M0.046 -0.23H0.356V-0.201H0.046Z'
  + 'M0.046 -0.047H0.356V-0.018H0.046Z'
  + 'M-0.027 -0.409V-0.462L0.115 -0.409H0.101V0.336Q0.101 0.34 0.073 0.35Q0.045 0.36 -0.004 0.36H-0.027Z'
  + 'M0.176 -0.043Q0.199 0.067 0.247 0.142Q0.295 0.217 0.361 0.265Q0.426 0.314 0.5 0.348L0.498 0.36Q0.408 0.376 0.371 0.481Q0.31 0.424 0.268 0.355Q0.226 0.287 0.201 0.192Q0.176 0.097 0.164 -0.038Z'
  + 'M0.346 0.015 0.483 0.117Q0.475 0.127 0.465 0.129Q0.454 0.131 0.434 0.125Q0.384 0.147 0.338 0.164Q0.292 0.181 0.25 0.19L0.241 0.178Q0.265 0.148 0.294 0.104Q0.323 0.059 0.346 0.015Z'
  + 'M-0.129 0.335Q-0.094 0.33 -0.033 0.32Q0.028 0.311 0.105 0.297Q0.182 0.283 0.264 0.268L0.266 0.278Q0.222 0.311 0.153 0.356Q0.083 0.401 -0.021 0.462Q-0.025 0.472 -0.033 0.479Q-0.04 0.486 -0.05 0.488Z'
  + 'M0.023 -0.409H0.271L0.327 -0.482L0.459 -0.385Q0.455 -0.379 0.445 -0.374Q0.436 -0.369 0.418 -0.367V-0.01Q0.418 -0.003 0.389 0.011Q0.359 0.025 0.305 0.025H0.281V-0.38H0.023Z'
  + 'M-0.205 -0.408Q-0.231 -0.354 -0.275 -0.297Q-0.318 -0.24 -0.373 -0.189Q-0.427 -0.138 -0.491 -0.101L-0.5 -0.108Q-0.47 -0.146 -0.444 -0.195Q-0.417 -0.243 -0.395 -0.296Q-0.373 -0.349 -0.358 -0.399Q-0.342 -0.448 -0.335 -0.488L-0.161 -0.431Q-0.164 -0.421 -0.174 -0.415Q-0.183 -0.409 -0.205 -0.408Z'
  + 'M-0.24 -0.414Q-0.159 -0.406 -0.113 -0.386Q-0.068 -0.367 -0.051 -0.342Q-0.033 -0.318 -0.036 -0.295Q-0.039 -0.272 -0.057 -0.256Q-0.075 -0.241 -0.1 -0.239Q-0.125 -0.237 -0.15 -0.255Q-0.161 -0.285 -0.188 -0.329Q-0.215 -0.374 -0.251 -0.412Z'
  + 'M-0.398 -0.188H-0.233L-0.173 -0.273Q-0.173 -0.273 -0.155 -0.256Q-0.136 -0.24 -0.111 -0.218Q-0.085 -0.195 -0.066 -0.176Q-0.07 -0.159 -0.093 -0.159H-0.39Z'
  + 'M-0.477 -0.035H-0.207L-0.146 -0.128Q-0.146 -0.128 -0.134 -0.117Q-0.123 -0.107 -0.106 -0.091Q-0.088 -0.075 -0.069 -0.056Q-0.051 -0.038 -0.036 -0.022Q-0.04 -0.006 -0.064 -0.006H-0.468Z'
  + 'M-0.326 -0.188H-0.201V0.312L-0.326 0.345Z'
  + 'M-0.486 0.328Q-0.447 0.323 -0.378 0.311Q-0.31 0.299 -0.223 0.283Q-0.135 0.268 -0.043 0.25L-0.041 0.261Q-0.091 0.296 -0.172 0.343Q-0.253 0.389 -0.374 0.451Q-0.378 0.462 -0.386 0.469Q-0.394 0.476 -0.402 0.479Z'
  + 'M-0.169 0.027 -0.029 0.067Q-0.032 0.077 -0.041 0.083Q-0.051 0.089 -0.068 0.09Q-0.09 0.13 -0.118 0.171Q-0.147 0.212 -0.175 0.244L-0.191 0.238Q-0.185 0.197 -0.179 0.139Q-0.173 0.081 -0.169 0.027Z'
  + 'M-0.442 0.034Q-0.382 0.074 -0.357 0.115Q-0.332 0.156 -0.334 0.191Q-0.335 0.226 -0.352 0.247Q-0.37 0.268 -0.396 0.268Q-0.421 0.268 -0.445 0.239Q-0.44 0.205 -0.44 0.17Q-0.44 0.135 -0.444 0.101Q-0.448 0.066 -0.454 0.038Z';

// 福 (good fortune), for Jade.
const FUKU = ''
  + 'M-0.096 -0.402H0.299L0.364 -0.487Q0.364 -0.487 0.384 -0.471Q0.405 -0.455 0.432 -0.432Q0.46 -0.41 0.482 -0.389Q0.478 -0.373 0.454 -0.373H-0.088Z'
  + 'M-0.051 -0.283V-0.336L0.091 -0.283H0.274L0.337 -0.353L0.455 -0.265Q0.451 -0.258 0.443 -0.254Q0.434 -0.249 0.417 -0.246V-0.079Q0.417 -0.076 0.387 -0.065Q0.358 -0.054 0.303 -0.054H0.278V-0.254H0.082V-0.072Q0.082 -0.065 0.053 -0.054Q0.025 -0.043 -0.027 -0.043H-0.051Z'
  + 'M-0.099 -0.001V-0.055L0.046 -0.001H0.312L0.379 -0.076L0.5 0.017Q0.495 0.025 0.486 0.03Q0.476 0.035 0.458 0.038V0.441Q0.458 0.445 0.427 0.458Q0.397 0.471 0.342 0.471H0.318V0.028H0.035V0.448Q0.035 0.455 0.006 0.468Q-0.024 0.481 -0.075 0.481H-0.099Z'
  + 'M0.041 -0.12H0.327V-0.091H0.041Z'
  + 'M-0.013 0.18H0.38V0.209H-0.013Z'
  + 'M0.113 0.006H0.241V0.386H0.113Z'
  + 'M-0.011 0.375H0.382V0.404H-0.011Z'
  + 'M-0.219 -0.094V0.445Q-0.219 0.449 -0.234 0.459Q-0.248 0.469 -0.273 0.478Q-0.298 0.487 -0.333 0.487H-0.359V0.022Z'
  + 'M-0.353 -0.485 -0.183 -0.471Q-0.184 -0.461 -0.192 -0.453Q-0.2 -0.446 -0.22 -0.443V-0.264H-0.353Z'
  + 'M-0.472 -0.275H-0.142V-0.246H-0.463Z'
  + 'M-0.245 -0.275H-0.248L-0.173 -0.345L-0.064 -0.228Q-0.071 -0.221 -0.08 -0.218Q-0.09 -0.215 -0.109 -0.213Q-0.147 -0.148 -0.206 -0.079Q-0.266 -0.011 -0.34 0.049Q-0.413 0.109 -0.492 0.151L-0.5 0.143Q-0.457 0.1 -0.417 0.048Q-0.377 -0.004 -0.343 -0.06Q-0.309 -0.116 -0.284 -0.171Q-0.258 -0.225 -0.245 -0.275Z'
  + 'M-0.233 -0.081Q-0.16 -0.062 -0.125 -0.033Q-0.09 -0.004 -0.084 0.026Q-0.077 0.055 -0.091 0.076Q-0.105 0.097 -0.13 0.102Q-0.156 0.107 -0.183 0.084Q-0.186 0.056 -0.196 0.028Q-0.205 -0.001 -0.218 -0.028Q-0.231 -0.055 -0.243 -0.076Z';

// The Mon's four, round its hole: 漢 字 通 宝, a coin of kanji, read
// top, bottom, right, left like an old coin's.
const MON = [
  'M-0.45 0.17Q-0.43 0.17 -0.43 0.17Q-0.42 0.16 -0.41 0.15Q-0.41 0.13 -0.4 0.12Q-0.39 0.11 -0.38 0.09Q-0.37 0.07 -0.35 0.02Q-0.32 -0.03 -0.29 -0.11Q-0.25 -0.19 -0.19 -0.31L-0.17 -0.31Q-0.18 -0.27 -0.2 -0.22Q-0.21 -0.18 -0.23 -0.13Q-0.24 -0.07 -0.26 -0.03Q-0.27 0.02 -0.28 0.05Q-0.29 0.09 -0.3 0.11Q-0.3 0.13 -0.31 0.16Q-0.31 0.19 -0.31 0.21Q-0.31 0.23 -0.3 0.25Q-0.3 0.27 -0.29 0.29Q-0.28 0.31 -0.27 0.34Q-0.26 0.36 -0.26 0.4Q-0.27 0.44 -0.29 0.46Q-0.32 0.49 -0.36 0.49Q-0.38 0.49 -0.4 0.48Q-0.42 0.47 -0.43 0.44Q-0.42 0.38 -0.42 0.33Q-0.42 0.28 -0.42 0.25Q-0.43 0.21 -0.44 0.2Q-0.45 0.2 -0.46 0.19Q-0.48 0.19 -0.5 0.19V0.17Q-0.5 0.17 -0.49 0.17Q-0.48 0.17 -0.46 0.17Q-0.45 0.17 -0.45 0.17ZM-0.44 -0.48Q-0.36 -0.48 -0.32 -0.46Q-0.27 -0.44 -0.25 -0.41Q-0.24 -0.38 -0.24 -0.36Q-0.24 -0.33 -0.26 -0.31Q-0.28 -0.3 -0.3 -0.29Q-0.33 -0.29 -0.36 -0.31Q-0.37 -0.34 -0.38 -0.37Q-0.4 -0.4 -0.41 -0.43Q-0.43 -0.45 -0.45 -0.47ZM-0.49 -0.25Q-0.42 -0.24 -0.38 -0.22Q-0.34 -0.2 -0.32 -0.17Q-0.31 -0.14 -0.31 -0.12Q-0.32 -0.1 -0.34 -0.08Q-0.36 -0.06 -0.38 -0.06Q-0.41 -0.06 -0.44 -0.08Q-0.44 -0.13 -0.46 -0.17Q-0.48 -0.21 -0.5 -0.25ZM-0.21 0.09H0.28L0.34 0.01Q0.34 0.01 0.36 0.02Q0.38 0.04 0.41 0.06Q0.44 0.08 0.46 0.1Q0.46 0.12 0.43 0.12H-0.2ZM-0.24 0.21H0.29L0.36 0.12Q0.36 0.12 0.37 0.13Q0.38 0.14 0.4 0.16Q0.42 0.17 0.44 0.19Q0.46 0.21 0.48 0.22Q0.48 0.24 0.45 0.24H-0.23ZM-0.09 -0.04H0.33V-0.01H-0.09ZM0.28 -0.21H0.27L0.33 -0.27L0.45 -0.18Q0.45 -0.17 0.44 -0.17Q0.43 -0.16 0.42 -0.16V-0Q0.42 0 0.4 0.01Q0.38 0.02 0.35 0.02Q0.33 0.03 0.3 0.03H0.28ZM0.04 -0.21H0.18V0.07Q0.18 0.12 0.17 0.17Q0.16 0.22 0.14 0.27Q0.11 0.32 0.06 0.36Q0.01 0.4 -0.07 0.43Q-0.15 0.46 -0.27 0.49L-0.28 0.48Q-0.18 0.44 -0.11 0.39Q-0.05 0.35 -0.02 0.3Q0.01 0.25 0.03 0.19Q0.04 0.13 0.04 0.07ZM0.16 0.21Q0.19 0.25 0.24 0.28Q0.3 0.31 0.36 0.32Q0.43 0.34 0.5 0.34L0.5 0.35Q0.46 0.36 0.43 0.4Q0.41 0.43 0.4 0.49Q0.3 0.45 0.24 0.39Q0.18 0.33 0.16 0.22ZM-0.18 -0.21V-0.26L-0.04 -0.21H0.31V-0.18H-0.05V0.02Q-0.05 0.02 -0.07 0.03Q-0.08 0.04 -0.11 0.05Q-0.13 0.06 -0.16 0.06H-0.18ZM-0.22 -0.37H-0.08V-0.49L0.09 -0.48Q0.09 -0.47 0.08 -0.46Q0.07 -0.45 0.06 -0.45V-0.37H0.16V-0.49L0.33 -0.48Q0.33 -0.47 0.32 -0.46Q0.31 -0.45 0.29 -0.45V-0.37H0.32L0.38 -0.45Q0.38 -0.45 0.4 -0.43Q0.42 -0.42 0.44 -0.39Q0.47 -0.37 0.49 -0.35Q0.48 -0.34 0.46 -0.34H0.29V-0.27Q0.29 -0.27 0.27 -0.26Q0.25 -0.25 0.19 -0.25H0.16V-0.34H0.06V-0.27Q0.06 -0.26 0.03 -0.25Q0.01 -0.24 -0.04 -0.24H-0.08V-0.34H-0.22Z',
  'M-0.3 -0.17H0.19V-0.14H-0.29ZM-0.49 0.09H0.28L0.35 -0.01Q0.35 -0.01 0.37 0Q0.38 0.01 0.4 0.03Q0.42 0.05 0.45 0.07Q0.47 0.09 0.49 0.1Q0.48 0.12 0.46 0.12H-0.48ZM-0.09 -0.04 0.11 -0.03Q0.11 -0 0.07 0V0.33Q0.07 0.38 0.06 0.41Q0.04 0.45 0 0.47Q-0.04 0.49 -0.13 0.5Q-0.14 0.46 -0.14 0.44Q-0.15 0.41 -0.17 0.39Q-0.18 0.38 -0.21 0.36Q-0.23 0.35 -0.28 0.34V0.33Q-0.28 0.33 -0.26 0.33Q-0.24 0.33 -0.21 0.33Q-0.17 0.34 -0.14 0.34Q-0.12 0.34 -0.11 0.34Q-0.09 0.34 -0.09 0.33Q-0.09 0.33 -0.09 0.32ZM-0.36 -0.33H0.37V-0.3H-0.36ZM-0.09 -0.5 0.11 -0.49Q0.11 -0.48 0.1 -0.47Q0.09 -0.46 0.07 -0.46V-0.31H-0.09ZM-0.36 -0.42H-0.35Q-0.32 -0.35 -0.31 -0.3Q-0.31 -0.25 -0.32 -0.21Q-0.33 -0.17 -0.36 -0.15Q-0.38 -0.13 -0.4 -0.13Q-0.43 -0.13 -0.45 -0.14Q-0.47 -0.16 -0.48 -0.18Q-0.49 -0.22 -0.48 -0.24Q-0.46 -0.27 -0.43 -0.29Q-0.42 -0.3 -0.4 -0.32Q-0.38 -0.34 -0.37 -0.37Q-0.36 -0.39 -0.36 -0.42ZM0.3 -0.33H0.29L0.36 -0.4L0.49 -0.28Q0.48 -0.28 0.47 -0.27Q0.47 -0.27 0.45 -0.27Q0.41 -0.25 0.36 -0.22Q0.31 -0.2 0.27 -0.18L0.26 -0.19Q0.27 -0.21 0.28 -0.23Q0.28 -0.26 0.29 -0.28Q0.3 -0.31 0.3 -0.33ZM0.14 -0.17H0.12L0.2 -0.25L0.33 -0.14Q0.32 -0.13 0.29 -0.12Q0.23 -0.09 0.16 -0.05Q0.09 -0.02 0.02 0H0Q0.03 -0.02 0.05 -0.05Q0.08 -0.08 0.1 -0.12Q0.12 -0.15 0.14 -0.17Z',
  'M-0.16 -0.21V-0.26L-0.01 -0.21H0.34V-0.18H-0.02V0.27Q-0.02 0.28 -0.04 0.29Q-0.06 0.3 -0.08 0.31Q-0.11 0.32 -0.14 0.32H-0.16ZM-0.1 -0.06H0.35V-0.03H-0.1ZM-0.1 0.08H0.35V0.11H-0.1ZM0.06 -0.21H0.2V0.28Q0.2 0.29 0.17 0.3Q0.14 0.31 0.09 0.31H0.06ZM-0.17 -0.43H0.33V-0.4H-0.16ZM0.25 -0.43H0.24L0.32 -0.5L0.44 -0.38Q0.44 -0.37 0.43 -0.37Q0.42 -0.37 0.4 -0.37Q0.37 -0.35 0.32 -0.34Q0.28 -0.32 0.23 -0.31Q0.18 -0.3 0.14 -0.29L0.13 -0.3Q0.16 -0.32 0.18 -0.34Q0.2 -0.36 0.22 -0.38Q0.24 -0.41 0.25 -0.43ZM-0.24 0.27Q-0.21 0.29 -0.18 0.31Q-0.16 0.32 -0.12 0.33Q-0.08 0.34 -0.03 0.34Q0.02 0.35 0.1 0.35Q0.15 0.35 0.22 0.35Q0.29 0.35 0.36 0.34Q0.43 0.34 0.5 0.34V0.35Q0.46 0.36 0.43 0.4Q0.41 0.43 0.41 0.48Q0.36 0.48 0.31 0.48Q0.26 0.48 0.2 0.48Q0.15 0.48 0.1 0.48Q0.02 0.48 -0.03 0.47Q-0.09 0.46 -0.13 0.44Q-0.17 0.42 -0.2 0.38Q-0.23 0.34 -0.25 0.28Q-0.27 0.31 -0.3 0.35Q-0.33 0.38 -0.35 0.42Q-0.38 0.45 -0.4 0.47Q-0.4 0.48 -0.41 0.49Q-0.41 0.5 -0.42 0.5L-0.49 0.34Q-0.46 0.33 -0.42 0.32Q-0.37 0.3 -0.33 0.28Q-0.28 0.26 -0.24 0.25ZM-0.24 0.02V0.26L-0.38 0.34V-0H-0.49L-0.5 -0.03H-0.4L-0.33 -0.12L-0.19 -0.01Q-0.19 -0 -0.21 0.01Q-0.22 0.01 -0.24 0.02ZM-0.45 -0.46Q-0.36 -0.45 -0.31 -0.43Q-0.26 -0.4 -0.25 -0.37Q-0.23 -0.34 -0.23 -0.31Q-0.23 -0.28 -0.25 -0.26Q-0.27 -0.24 -0.3 -0.24Q-0.33 -0.23 -0.37 -0.26Q-0.37 -0.29 -0.39 -0.33Q-0.4 -0.37 -0.42 -0.4Q-0.43 -0.43 -0.45 -0.46ZM-0.05 -0.35Q0.05 -0.35 0.11 -0.34Q0.18 -0.33 0.21 -0.31Q0.24 -0.29 0.24 -0.27Q0.25 -0.25 0.23 -0.23Q0.22 -0.21 0.2 -0.2Q0.17 -0.19 0.15 -0.2Q0.12 -0.2 0.1 -0.22Q0.08 -0.25 0.04 -0.28Q0.01 -0.31 -0.06 -0.34ZM0.29 -0.21H0.28L0.34 -0.28L0.47 -0.18Q0.47 -0.17 0.46 -0.16Q0.45 -0.16 0.43 -0.15V0.19Q0.43 0.23 0.42 0.26Q0.41 0.29 0.38 0.3Q0.35 0.32 0.28 0.33Q0.28 0.3 0.28 0.28Q0.28 0.25 0.27 0.24Q0.27 0.23 0.26 0.22Q0.25 0.21 0.23 0.2V0.19Q0.23 0.19 0.23 0.19Q0.24 0.19 0.25 0.19Q0.25 0.19 0.26 0.19Q0.27 0.19 0.28 0.19Q0.28 0.19 0.29 0.19Q0.29 0.18 0.29 0.17Z',
  'M-0.49 0.45H0.28L0.36 0.35Q0.36 0.35 0.37 0.36Q0.39 0.38 0.41 0.39Q0.43 0.41 0.45 0.43Q0.48 0.45 0.5 0.46Q0.49 0.48 0.47 0.48H-0.49ZM-0.38 -0.09H0.19L0.26 -0.19Q0.26 -0.19 0.28 -0.18Q0.29 -0.17 0.31 -0.15Q0.33 -0.13 0.35 -0.12Q0.38 -0.1 0.4 -0.08Q0.39 -0.06 0.37 -0.06H-0.38ZM-0.38 0.15H0.2L0.27 0.05Q0.27 0.05 0.28 0.06Q0.29 0.07 0.32 0.09Q0.34 0.11 0.36 0.12Q0.38 0.14 0.4 0.16Q0.4 0.18 0.37 0.18H-0.37ZM-0.08 -0.09H0.07V0.47H-0.08ZM0.13 0.2Q0.21 0.21 0.25 0.24Q0.29 0.26 0.31 0.29Q0.32 0.32 0.32 0.34Q0.31 0.37 0.29 0.39Q0.27 0.4 0.24 0.4Q0.21 0.4 0.18 0.38Q0.18 0.35 0.17 0.32Q0.16 0.29 0.15 0.26Q0.14 0.23 0.12 0.21ZM-0.36 -0.31H0.38V-0.28H-0.36ZM-0.09 -0.48 0.11 -0.47Q0.11 -0.46 0.1 -0.45Q0.1 -0.44 0.07 -0.44V-0.29H-0.09ZM-0.36 -0.38H-0.35Q-0.32 -0.32 -0.32 -0.26Q-0.32 -0.21 -0.34 -0.17Q-0.35 -0.14 -0.38 -0.12Q-0.4 -0.11 -0.42 -0.11Q-0.45 -0.11 -0.47 -0.12Q-0.49 -0.13 -0.5 -0.16Q-0.51 -0.19 -0.49 -0.22Q-0.47 -0.24 -0.44 -0.26Q-0.43 -0.27 -0.41 -0.29Q-0.39 -0.3 -0.38 -0.33Q-0.36 -0.35 -0.36 -0.38ZM0.31 -0.31H0.3L0.37 -0.38L0.5 -0.26Q0.49 -0.25 0.46 -0.24Q0.44 -0.23 0.4 -0.21Q0.37 -0.19 0.34 -0.17Q0.31 -0.15 0.28 -0.14L0.27 -0.15Q0.28 -0.17 0.28 -0.2Q0.29 -0.23 0.3 -0.26Q0.3 -0.28 0.31 -0.31Z'
];

// A token's colour: coin.<design>.<key> in tokens.js.
const color = (design, key) => `var(--color-coin-${design}-${key})`;

// Each design: its kanji (one in the middle, or Mon's four round the
// hole), whether its edge is ridged, its ring of dots, and its hole.
const DESIGNS = {
  gold:   { mark: KIN, ridges: true, dots: true },
  silver: { mark: GIN, ridges: true, dots: true },
  mon:    { marks: MON, hole: true },
  jade:   { mark: FUKU, ring: true }
};
const DEFAULT = 'gold';

// A design's gradients and kanji, once per page each: hidden, but not
// display: none, which would stop the coins using them (styles.css
// .coin-defs). Ids carry the design: coin-silver-face.
function gradient(design, name, [x1, y1, x2, y2], stops) {
  return `<linearGradient id="coin-${design}-${name}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">`
    + stops.map(([at, key]) => `<stop offset="${at}" style="stop-color:${color(design, key)}"/>`).join('')
    + '</linearGradient>';
}

function defsOf(design) {
  const d = DESIGNS[design];
  const slant = [0.15, 0.05, 0.85, 0.95];
  const marks = d.marks
    ? d.marks.map((path, i) => `<path id="coin-${design}-mark${i}" d="${path}"/>`).join('')
    : `<path id="coin-${design}-mark" d="${d.mark}"/>`;
  return gradient(design, 'face', slant, [[0, 'faceLight'], [0.5, 'face'], [1, 'faceDeep']])
    + gradient(design, 'field', slant, [[0, 'fieldDeep'], [1, 'fieldLight']])
    + gradient(design, 'edge', [0, 0, 0, 1], [[0, 'edge'], [1, 'edgeDeep']])
    + gradient(design, 'mark', [0, 0, 1, 1], [[0, 'mark'], [1, 'markDeep']])
    + marks;
}

function defs(design) {
  if (document.getElementById(`coin-${design}-face`)) return;
  let box = document.querySelector('.coin-defs defs');
  if (!box) {
    document.body.insertAdjacentHTML('beforeend', '<svg class="coin-defs" aria-hidden="true" focusable="false"><defs></defs></svg>');
    box = document.querySelector('.coin-defs defs');
  }
  box.insertAdjacentHTML('beforeend', defsOf(design));
}

// On a 32 grid, the face's centre at 16, 14.6, radius 12.8: the edge (the
// face again, 2.6 lower) and its ridges, the face (the raised rim), the
// sunken field and its line, the dots (or Jade's ring), the kanji raised
// (a shadow below right, a light above left, then the kanji itself), and a
// glint at the top left. Mon has a square hole through it, its four kanji
// round it. Stroke widths are part of the drawing, so they're here.
const RIDGES = 'M4.1 19.31V21.91M5.7 22.2V24.8M7.3 23.99V26.59M8.9 25.25V27.85M10.5 26.16V28.76M12.1 26.79V29.39M13.7 27.19V29.79M15.3 27.38V29.98M16.9 27.37V29.97M18.5 27.15V29.75M20.1 26.73V29.33M21.7 26.06V28.66M23.3 25.11V27.71M24.9 23.8V26.4M26.5 21.92V24.52';
const DOTS = [[16, 5.7], [20.45, 6.89], [23.71, 10.15], [24.9, 14.6], [23.71, 19.05], [20.45, 22.31], [16, 23.5], [11.55, 22.31], [8.29, 19.05], [7.1, 14.6], [8.29, 10.15], [11.55, 6.89]];
// A circle as a path, so a hole can be cut from it (evenodd).
const ring = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const square = (cx, cy, h) => `M${cx - h} ${cy - h}h${h * 2}v${h * 2}h${-h * 2}Z`;
// Mon: the hole, half its width, and the raised rim round it.
const HOLE = 2.6;
const HOLE_RIM = 3.7;
// Mon's kanji: where each sits (top, bottom, right, left) and how big.
const MON_AT = [[16, 8.6], [16, 20.6], [22, 14.6], [10, 14.6]];
const MON_SIZE = 3.6;

function raised(design, href, x, y, size) {
  const at = (dx, dy) => `transform="translate(${x + dx} ${y + dy}) scale(${size})"`;
  return `<use href="#${href}" style="fill:${color(design, 'shadow')}" ${at(size * 0.033, size * 0.043)}/>`
    + `<use href="#${href}" style="fill:${color(design, 'mark')}" ${at(size * -0.024, size * -0.029)}/>`
    + `<use href="#${href}" fill="url(#coin-${design}-mark)" ${at(0, 0)}/>`;
}

function svgOf(design) {
  const d = DESIGNS[design];
  const line = color(design, 'line');
  const hole = d.hole ? square(16, 14.6, HOLE) : '';
  let out = '<svg viewBox="1.8 1.7 28.4 28.4" aria-hidden="true" focusable="false">'
    // The edge, holed where the face's hole shows through to the page.
    + `<path fill="url(#coin-${design}-edge)" fill-rule="evenodd" d="${ring(16, 17.2, 12.8)}${d.hole ? square(16, 17.2, HOLE) : ''}"/>`;
  if (d.ridges) out += `<path style="stroke:${color(design, 'ridge')}" class="coin-ridge" stroke-width="0.55" stroke-linecap="round" d="${RIDGES}"/>`;
  out += `<path fill="url(#coin-${design}-face)" fill-rule="evenodd" style="stroke:${line}" stroke-width="0.5" d="${ring(16, 14.6, 12.8)}${hole}"/>`
    + `<path fill="url(#coin-${design}-field)" fill-rule="evenodd" style="stroke:${line}" stroke-width="0.6" d="${ring(16, 14.6, 10.4)}${d.hole ? square(16, 14.6, HOLE_RIM) : ''}"/>`;
  if (d.hole) out += `<path fill="url(#coin-${design}-face)" fill-rule="evenodd" style="stroke:${line}" stroke-width="0.5" d="${square(16, 14.6, HOLE_RIM)}${hole}"/>`;
  if (d.dots) out += `<g style="fill:${color(design, 'dot')}">${DOTS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.6"/>`).join('')}</g>`;
  if (d.ring) out += `<path fill="none" style="stroke:${color(design, 'dot')}" stroke-width="0.5" d="${ring(16, 14.6, 8.9)}"/>`;
  if (d.marks) out += d.marks.map((_, i) => raised(design, `coin-${design}-mark${i}`, MON_AT[i][0], MON_AT[i][1], MON_SIZE)).join('');
  else out += raised(design, `coin-${design}-mark`, 16, 14.6, 10.5);
  return out
    + `<path style="stroke:${color(design, 'shine')}" stroke-width="1.1" stroke-linecap="round" fill="none" d="M7.2 9.2A10.4 10.4 0 0 1 12.4 4.6"/>`
    + '</svg>';
}

const drawn = {};
export function coin(design = (typeof document !== 'undefined' && document.documentElement.dataset.coin) || DEFAULT) {
  const id = DESIGNS[design] ? design : DEFAULT;
  defs(id);
  const node = el('span', { class: 'coin', 'aria-hidden': 'true', 'data-coin': id });
  node.innerHTML = drawn[id] || (drawn[id] = svgOf(id));
  return node;
}

// The designs coin() draws, for the start-up check (js/registry.js).
export const COIN_DESIGNS = Object.keys(DESIGNS);

// A character no translation uses, to mark the coin's place in the text.
const MARK = '\uE000';
export function withCoin(render) {
  return render(MARK).split(MARK).flatMap((text, i) => (i ? [coin(), text] : [text]));
}
