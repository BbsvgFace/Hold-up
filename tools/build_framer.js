#!/usr/bin/env node
/*
 * Build the Framer code components for the Hold up case study from index.html (the v3 page).
 *
 *   node tools/build_framer.js
 *
 * Writes:
 *   framer/HoldUpCaseStudy.tsx      the case study as one Framer code component (page body, styles, scripts)
 *   framer/HoldUpPrototypeHTML.tsx  the interactive prototype (the iframe srcdoc), imported by the component
 *   framer/media/*                  the images and videos embedded in index.html, one file per component property
 *
 * How the page becomes a component:
 * - The page's own nav and footer are left out: the Framer site's Navigation Bar and footer take over.
 *   The footer's "not affiliated with BookMyShow" line stays, at the end of the last section.
 * - CSS is scoped to .hu-in, width media queries become container queries on the component, vw becomes cqw
 *   (except for the full-screen prototype, which keeps real viewport units).
 * - The page scripts run inside init(root, onCanvas) with shimmed globals, so listeners, observers and
 *   timers are cleaned up on unmount.
 * - The base64 images and videos become component properties (%%key%% placeholders in the markup),
 *   so they are hosted by Framer instead of being bundled into the component.
 * - The hero gets the tagline from v2 ("Holding seats for friends who haven't paid yet") on a dark band, and the
 *   details row is styled like the other case studies on bhargavramch.com. The page title itself is native
 *   Framer layers (see framer/README.md).
 *
 * build(src) is a pure function, so the same code can run inside a Framer agent program.
 */
const KEYS = ["hero", "v1", "v1Poster", "v2", "v2Poster", "v3", "v3Poster", "v4", "v4Poster", "v5", "v5Poster", "pairConfirm", "pairSeatmap", "flowBest", "flowWorst", "endHome"]

function build(src) {
    const P = ".hu-in"
    const vw = (s) => s.replace(/(\d*\.?\d+)vw/g, "$1cqw")
    const must = (cond, msg) => { if (!cond) throw new Error("build: " + msg) }

    // ---------- prototype (iframe srcdoc), decoded ----------
    const sm = src.match(/<iframe srcdoc="([^"]*)"/)
    must(sm, "srcdoc not found")
    const ent = { lt: "<", gt: ">", quot: "\"", amp: "&", apos: "'" }
    const protoHTML = sm[1].replace(/&(#x[0-9a-f]+|#\d+|lt|gt|quot|amp|apos);/gi, (s, e) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ent[e.toLowerCase()])
    const src2 = src.replace(sm[0], "<iframe data-proto=\"1\"")

    // ---------- CSS ----------
    let css = src2.split("<style>")[1].split("</style>")[0].replace(/\/\*[\s\S]*?\*\//g, "")
    function parse(s) {
        const out = []; let i = 0; const n = s.length
        while (i < n) {
            while (i < n && " \n\t\r".includes(s[i])) i++
            if (i >= n) break
            let j = i
            while (j < n && s[j] !== "{" && s[j] !== ";") j++
            const head = s.slice(i, j).trim()
            if (j < n && s[j] === ";") { out.push(["at", head, null]); i = j + 1; continue }
            let depth = 0, k = j
            while (k < n) { if (s[k] === "{") depth++; else if (s[k] === "}") { depth--; if (depth === 0) break } k++ }
            out.push([head.startsWith("@") ? "at" : "rule", head, s.slice(j + 1, k)])
            i = k + 1
        }
        return out
    }
    function splitSel(sel) {
        const parts = []; let d = 0, cur = ""
        for (const ch of sel) { if ("([".includes(ch)) d++; if (")]".includes(ch)) d--; if (ch === "," && d === 0) { parts.push(cur); cur = "" } else cur += ch }
        parts.push(cur)
        return parts.map((p) => p.trim()).filter(Boolean)
    }
    const DROP = /^(nav\b|footer\b|html\.pfs nav)/
    const GLOBAL = /^html\.pfs/ // page-level scroll lock while the prototype is full screen: keep unscoped
    function scopeOne(sel) {
        if (sel === ":root" || sel === "html" || sel === "body") return P
        if (sel.startsWith("html ") || sel.startsWith("body ")) return P + " " + sel.split(" ").slice(1).join(" ")
        return P + " " + sel
    }
    function rules(items) {
        let o = ""
        for (const [k, h, b] of items) {
            if (k !== "rule") continue
            const parts = splitSel(h).filter((s) => !DROP.test(s))
            if (!parts.length) continue
            const glob = parts.filter((s) => GLOBAL.test(s))
            const loc = parts.filter((s) => !GLOBAL.test(s))
            // keep real viewport units for the fixed full-screen prototype
            const body = /\.fs\b/.test(h) ? b : vw(b)
            if (glob.length) o += glob.join(",") + "{" + b + "}"
            if (loc.length) o += [...new Set(loc.map(scopeOne))].join(",") + "{" + body + "}"
        }
        return o
    }
    let out = ""
    for (const [kind, head, body] of parse(css)) {
        if (kind === "rule") out += rules([[kind, head, body]])
        else if (head.startsWith("@media") && /(min|max)-width/.test(head)) { const r = rules(parse(body)); if (r) out += "@container hu " + head.slice(6).trim() + "{" + r + "}" }
        else if (head.startsWith("@media")) { const r = rules(parse(body)); if (r) out += head + "{" + r + "}" }
        else if (head.startsWith("@keyframes")) out += head + "{" + vw(body) + "}"
        else out += head + (body != null ? "{" + body + "}" : ";")
    }
    const extra = P + "{position:relative;width:100%;overflow-x:clip;text-align:left;font-family:var(--F);background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased;font-size:16px;line-height:1.68}"
    const extraEnd = P + " .disc{margin-top:clamp(36px,5cqw,56px);font-size:13px;line-height:1.5;color:var(--faint);text-align:center;text-wrap:balance}" +
        P + " .pframe iframe{display:block}"
    let CSS = (extra + out + extraEnd).replace(/\s*\n\s*/g, "")
    CSS += [
        // entry: dark band continuing from the page title, tagline, then the hero image (its top is the same near-black)
        `${P} .sr-only{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}`,
        `${P} header.hero.heroimg{background:linear-gradient(180deg,#000 0,#15040A 160px);padding-top:clamp(44px,5.5cqw,72px)}`,
        `${P} header.hero.heroimg .hero-text{position:relative;z-index:2;padding:0 24px;margin:0 auto clamp(8px,2cqw,24px)}`,
        `${P} header.hero .hero-sub{font-family:"Google Sans Flex",var(--F);font-size:clamp(17px,1.8cqw,22px);line-height:1.4;color:rgba(255,255,255,.86);max-width:36ch;margin:0 auto;text-align:center;text-wrap:balance}`,
        // details row: ruled top and bottom, dividers, small caps labels (as on the Re-routing Devotion case study)
        `${P} .meta.meta{display:grid;grid-template-columns:1fr 1.15fr 1.6fr 1.35fr;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}`,
        `${P} .meta.meta>div{flex:none;min-width:0;padding:22px 20px 24px 0;border-left:0;border-top:0}`,
        `${P} .meta.meta>div+div{padding-left:20px;border-left:1px solid var(--line)}`,
        `${P} .meta.meta span{display:block;font-family:"Google Sans Flex",var(--F);font-size:11.5px;letter-spacing:.11em;text-transform:uppercase;color:var(--faint);font-weight:600;margin-bottom:8px}`,
        `${P} .meta.meta b{display:block;font-size:14.5px;line-height:1.6;color:var(--ink);font-weight:400;text-wrap:pretty}`,
        `@container hu (max-width:700px){${P} .meta.meta{grid-template-columns:1fr 1fr}${P} .meta.meta>div{padding:16px 10px 16px 0}${P} .meta.meta>div+div{padding-left:10px}${P} .meta.meta>div:nth-child(3){padding-left:0;border-left:0;border-top:1px solid var(--line)}${P} .meta.meta>div:nth-child(4){border-top:1px solid var(--line)}${P} header.hero.heroimg{padding-top:44px}}`,
    ].join("")
    // fade the top of the hero image into the dark band
    CSS += `${P} header.hero.heroimg img{-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 90px);mask-image:linear-gradient(180deg,transparent 0,#000 90px)}`

    // ---------- HTML ----------
    let body = src2.split("<body")[1]
    body = body.slice(body.indexOf(">") + 1).split("<script>")[0]
    body = body.replace(/<!--[\s\S]*?-->/g, "")
    const n0 = body.length
    body = body.replace(/<nav id="nav">[\s\S]*?<\/nav>/, "")
    body = body.replace(/<footer>[\s\S]*?<\/footer>/, "")
    must(body.length < n0 && !body.includes("<nav") && !body.includes("<footer"), "nav/footer not removed")
    // the footer's disclaimer stays, at the end of the last section
    const lastFig = body.lastIndexOf("</figure>")
    must(lastFig > 0, "closing figure not found")
    body = body.slice(0, lastFig + 9) + " <p class=\"disc\">This is a self-directed product design concept and is not affiliated with BookMyShow.</p>" + body.slice(lastFig + 9)
    const media = []
    body = body.replace(/((?:src|poster)=")(data:[^;"]+;base64,[^"]+)"/g, (m, a, uri) => { const key = KEYS[media.length]; media.push({ key, uri }); return a + "%%" + key + "%%\"" })
    must(media.length === KEYS.length, "expected " + KEYS.length + " media, found " + media.length)
    must(!/data:[a-z]+\/[a-z0-9.+-]+;base64/i.test(body), "data URI left in body")
    body = body.replace(/>\s+</g, "> <").trim()
    let HTML = vw(body)
    // hero: tagline above the image (the page title is native Framer text above the component)
    const heroOpen = '<header class="hero heroimg" id="top"> <img'
    must(HTML.includes(heroOpen), "hero markup not found")
    HTML = HTML.replace(heroOpen, '<header class="hero heroimg" id="top"> <div class="hero-text"> <h1 class="sr-only">Hold up</h1> <p class="hero-sub">Holding seats for friends who haven\'t paid yet</p> </div> <img')

    // ---------- JS ----------
    const scripts = [...src2.split("<body")[1].matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1].trim())
    must(scripts.length === 4, "expected 4 scripts, found " + scripts.length)
    must(scripts[0].includes("hamburger menu") && scripts[0].includes("--vw"), "script 0 is not the nav script")
    // script 0 is the page nav (replaced by the Framer Navigation Bar) and a --vw helper (the component sets --vw itself)
    let js = scripts.slice(1).join("\n")
    const rep = (a, b) => { must(js.includes(a), "missing: " + a.slice(0, 70)); js = js.split(a).join(b) }
    rep("document.documentElement.classList", "D.documentElement.classList")
    rep("history.pushState({pfs:1},'');", "")
    rep("wrap.classList.add('fs');", "wrap.classList.add('fs'); lift(true);")
    rep("wrap.classList.remove('fs');", "wrap.classList.remove('fs'); lift(false);")
    const JS = js.replace(/window\./g, "W.")

    const FONT_URL = src.match(/<link href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"/)[1].replace(/&amp;/g, "&")

    const PRE = `
    const ac = new AbortController()
    const dead = { v: false }
    const obs: any[] = []
    const ivs: any[] = []
    const W: any = window
    const D: any = window.document
    const sig = (o?: any) => (typeof o === "object" && o ? { ...o, signal: ac.signal } : { capture: !!o, signal: ac.signal })
    const addEventListener = (t: string, f: any, o?: any) => W.addEventListener(t, f, sig(o))
    const requestAnimationFrame = (f: any) => (dead.v ? 0 : W.requestAnimationFrame((t: number) => { if (!dead.v) f(t) }))
    const setTimeout = (f: any, ms?: number) => W.setTimeout(() => { if (!dead.v) f() }, ms)
    const clearTimeout = (id: any) => W.clearTimeout(id)
    const setInterval = (f: any, ms?: number) => { const id = W.setInterval(() => { if (!dead.v) f() }, ms); ivs.push(id); return id }
    const clearInterval = (id: any) => W.clearInterval(id)
    class IntersectionObserver extends W.IntersectionObserver { constructor(cb: any, o?: any) { super(cb, o); obs.push(this) } }
    class ResizeObserver extends W.ResizeObserver { constructor(cb: any) { super(cb); obs.push(this) } }
    // the prototype's full-screen fallback (iOS) is position:fixed, which the size container would trap: lift it out while open
    const host: any = root.parentElement
    const lift = (on: boolean) => { if (host) host.style.containerType = on ? "normal" : "inline-size" }
    const history = { pushState() {}, back() {} }
    const document: any = {
        documentElement: { get scrollHeight() { return root.getBoundingClientRect().bottom + W.scrollY }, get clientWidth() { return root.clientWidth }, classList: root.classList, style: root.style },
        body: root,
        createElement: (t: string) => D.createElement(t),
        querySelector: (s: string) => root.querySelector(s),
        querySelectorAll: (s: string) => root.querySelectorAll(s),
        getElementById: (id: string) => root.querySelector("#" + id),
        addEventListener: (t: string, f: any, o?: any) => D.addEventListener(t, f, sig(o)),
        exitFullscreen: () => D.exitFullscreen(),
        get fullscreenElement() { return D.fullscreenElement },
        get fonts() { return D.fonts },
        get hidden() { return D.hidden },
        get activeElement() { return D.activeElement },
    }
    // --vw: the component's own width (the page used the viewport width without the scrollbar)
    const setVW = () => root.style.setProperty("--vw", root.clientWidth + "px")
    setVW()
    new ResizeObserver(setVW).observe(root)
    // the prototype runs in an iframe whose document is set here, so the page markup stays small
    const pf: any = root.querySelector("iframe[data-proto]")
    if (pf && !pf.srcdoc) pf.srcdoc = PROTO_HTML
`
    const POST = `
    root.querySelectorAll("video").forEach((v: any) => { v.muted = true; const p = v.play && v.play(); if (p && p.catch) p.catch(() => {}) })
    return () => {
        dead.v = true
        ac.abort()
        obs.forEach((o) => o.disconnect())
        ivs.forEach((id) => W.clearInterval(id))
        root.querySelectorAll("video").forEach((v: any) => { try { v.pause() } catch (e) {} })
        D.documentElement.classList.remove("pfs")
        lift(false)
        if (D.fullscreenElement && root.contains(D.fullscreenElement)) D.exitFullscreen().catch(() => {})
    }
`
    const indent = (s) => s.split("\n").map((l) => (l ? "        " + l : l)).join("\n")
    const TITLES = { hero: "Hero", pairConfirm: "Mockup: confirm", pairSeatmap: "Mockup: seat map", flowBest: "Flow: perfect booking", flowWorst: "Flow: pain points", endHome: "Closing image" }
    const controls = KEYS.map((k) => {
        const isVideo = /^v\d$/.test(k)
        const isPoster = /Poster$/.test(k)
        const title = TITLES[k] || (isVideo ? "Screen " + k.slice(1) + " video" : "Screen " + k[1] + " poster")
        return isVideo
            ? `    ${k}: { type: ControlType.File, title: ${JSON.stringify(title)}, allowedFileTypes: ["mp4"] },`
            : `    ${k}: { type: ControlType.Image, title: ${JSON.stringify(title)} },`
    }).join("\n")

    const main = `// @ts-nocheck
// Hold up: group seat holds for BookMyShow (product design case study).
// Generated by tools/build_framer.js from index.html (the v3 page) in github.com/BbsvgFace/Hold-up.
// Edit the site and rebuild, or edit the strings below directly in Framer.
// The page's own nav and footer are left out: the Framer Navigation Bar and footer take over.
// CSS is scoped to .hu-in; width media queries became container queries on this component, and vw became cqw.
// Images and videos are the ones embedded in the repo's index.html, uploaded to Framer and passed in as properties.
import { useEffect, useRef } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"
import { PROTO_HTML } from "./HoldUpPrototypeHTML.tsx"

const FONT_URL: string = ${JSON.stringify(FONT_URL)}
const CSS: string = ${JSON.stringify(CSS)}
const HTML: string = ${JSON.stringify(HTML)}

function init(root: HTMLElement, onCanvas: boolean): () => void {
${PRE}
    try {
${indent(JS)}
    } catch (err) {
        console.error("[HoldUp]", err)
    }
${POST}
}

const esc = (s: string) => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;")

/**
 * @framerIntrinsicWidth 1200
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function HoldUpCaseStudy(props: { style?: React.CSSProperties; [k: string]: any }) {
    const ref = useRef<HTMLDivElement>(null)
    const html = HTML.replace(/%%(\\w+)%%/g, (_m: string, k: string) => esc(props[k]))

    useEffect(() => {
        const root = ref.current
        if (!root) return
        return init(root, RenderTarget.current() === RenderTarget.canvas)
    }, [html])

    return (
        <div style={{ ...props.style, width: "100%", containerType: "inline-size", containerName: "hu" } as React.CSSProperties}>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
            <link rel="stylesheet" href={FONT_URL} />
            <style dangerouslySetInnerHTML={{ __html: CSS }} />
            <div ref={ref} className="hu-in" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
    )
}

addPropertyControls(HoldUpCaseStudy, {
${controls}
})
`
    const proto = `// @ts-nocheck
// The interactive prototype embedded in the Hold up case study (the iframe srcdoc from index.html in github.com/BbsvgFace/Hold-up).
// Generated by tools/build_framer.js.
export const PROTO_HTML: string = ${JSON.stringify(protoHTML)}
`
    return { main, proto, media, sizes: { css: CSS.length, html: HTML.length, js: JS.length, proto: protoHTML.length } }
}

if (typeof require !== "undefined" && require.main === module) {
    const fs = require("fs")
    const path = require("path")
    const repo = path.resolve(__dirname, "..")
    const out = path.join(repo, "framer")
    const b = build(fs.readFileSync(path.join(repo, "index.html"), "utf8"))
    fs.mkdirSync(path.join(out, "media"), { recursive: true })
    fs.writeFileSync(path.join(out, "HoldUpCaseStudy.tsx"), b.main)
    fs.writeFileSync(path.join(out, "HoldUpPrototypeHTML.tsx"), b.proto)
    const EXT = { "image/jpeg": "jpg", "image/png": "png", "video/mp4": "mp4" }
    for (const m of b.media) {
        const [, mime, data] = m.uri.match(/^data:([^;]+);base64,(.*)$/)
        fs.writeFileSync(path.join(out, "media", m.key + "." + (EXT[mime] || "bin")), Buffer.from(data, "base64"))
    }
    console.log("main", b.main.length, "proto", b.proto.length, "media", b.media.length, b.sizes)
}

if (typeof module !== "undefined") module.exports = { build, KEYS }
